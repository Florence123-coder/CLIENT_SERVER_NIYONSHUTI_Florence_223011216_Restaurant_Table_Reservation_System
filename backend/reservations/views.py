
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.db.models import Count
from django.db import connection

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework import status

from .forms import ReservationForm
from .models import RestaurantTable, Reservation
from .serializers import (
    RestaurantTableSerializer,
    ReservationSerializer
)


def check_authenticated(request):
    return getattr(request.user, "is_authenticated", False)


def check_role(request, allowed_roles):
    return (
        check_authenticated(request)
        and getattr(request.user, "role", None) in allowed_roles
    )


def authentication_required():
    return Response(
        {"error": "Please log in to access this feature."},
        status=status.HTTP_401_UNAUTHORIZED
    )


# Existing HTML reservation form
def make_reservation(request):
    if request.method == "POST":
        form = ReservationForm(request.POST)

        if form.is_valid():
            form.save()
            messages.success(
                request,
                "Reservation created successfully!"
            )
            return redirect("make_reservation")

    else:
        form = ReservationForm()

    return render(
        request,
        "reservations/make_reservation.html",
        {"form": form}
    )


# API: List and create restaurant tables
@api_view(["GET", "POST"])
def api_tables(request):

    if not check_authenticated(request):
        return authentication_required()

    if request.method == "GET":

        tables = RestaurantTable.objects.all()

        serializer = RestaurantTableSerializer(
            tables,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    # Only hosts can create restaurant tables.
    if not check_role(request, ["host"]):
        return Response(
            {"error": "Only hosts can create restaurant tables."},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = RestaurantTableSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "message": "Table created successfully!",
                "table": serializer.data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# API: List and create reservations
@api_view(["GET", "POST"])
def api_reservations(request):

    if not check_authenticated(request):
        return authentication_required()

    user_role = request.user.role

    if request.method == "GET":

        reservations = Reservation.objects.select_related(
            "table"
        ).all()

        # Guests see only their own reservations.
        if user_role == "guest":
            reservations = reservations.filter(
                created_by=request.user.id
            )

        elif user_role != "host":
            return Response(
                {"error": "You are not authorized."},
                status=status.HTTP_403_FORBIDDEN
            )

        reservations = reservations.order_by(
            "-reservation_date",
            "-reservation_time"
        )

        paginator = PageNumberPagination()
        paginator.page_size = 5

        page = paginator.paginate_queryset(
            reservations,
            request
        )

        serializer = ReservationSerializer(
            page,
            many=True,
            context={"request": request}
        )

        return paginator.get_paginated_response(
            serializer.data
        )

    # POST: Guests and hosts can create reservations.
    if user_role not in ["guest", "host"]:
        return Response(
            {"error": "You are not authorized to create reservations."},
            status=status.HTTP_403_FORBIDDEN
        )

    serializer = ReservationSerializer(
        data=request.data,
        context={"request": request}
    )

    if serializer.is_valid():
        serializer.save(created_by=request.user.id)

        return Response(
            {
                "message": "Reservation created successfully!",
                "reservation": serializer.data
            },
            status=status.HTTP_201_CREATED
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST
    )


# API: Retrieve, update and delete one reservation
@api_view(["GET", "PATCH", "DELETE"])
def api_reservation_detail(request, pk):

    if not check_authenticated(request):
        return authentication_required()

    user_role = request.user.role

    reservations = Reservation.objects.select_related("table")

    # Guests can access only reservations they created.
    if user_role == "guest":
        reservations = reservations.filter(
            created_by=request.user.id
        )

    elif user_role != "host":
        return Response(
            {"error": "You are not authorized."},
            status=status.HTTP_403_FORBIDDEN
        )

    reservation = get_object_or_404(
        reservations,
        pk=pk
    )

    if request.method == "GET":

        serializer = ReservationSerializer(
            reservation,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    elif request.method == "PATCH":

        serializer = ReservationSerializer(
            reservation,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    "message": "Reservation updated successfully!",
                    "reservation": serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    elif request.method == "DELETE":

        reservation.delete()

        return Response(
            {"message": "Reservation deleted successfully!"},
            status=status.HTTP_200_OK
        )


# API: Reservations per night analytics
@api_view(["GET"])
def reservations_per_night(request):

    if not check_authenticated(request):
        return authentication_required()

    # Only hosts can view analytics.
    if not check_role(request, ["host"]):
        return Response(
            {"error": "Only hosts can view analytics."},
            status=status.HTTP_403_FORBIDDEN
        )

    analytics = (
        Reservation.objects
        .exclude(status="Rejected")
        .values("reservation_date")
        .annotate(total_reservations=Count("id"))
        .order_by("reservation_date")
    )

    results = [
        {
            "night": item["reservation_date"],
            "total_reservations": item["total_reservations"]
        }
        for item in analytics
    ]

    return Response(
        results,
        status=status.HTTP_200_OK
    )

# API: Admin-only host approval
@api_view(["GET", "POST"])
def host_requests(request):

    # Only the project owner can manage host requests.
    ADMIN_USER_ID = "24c172c2-0b20-4433-b3f6-c8a2f7f4bba4"

    if not check_authenticated(request):
        return authentication_required()

    if str(request.user.id) != ADMIN_USER_ID:
        return Response(
            {"error": "Only the administrator can manage host requests."},
            status=status.HTTP_403_FORBIDDEN
        )

    if request.method == "GET":
        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT id, full_name, created_at
                    FROM public.profiles
                    WHERE role = 'pending_host'
                    AND approval_status = 'pending'
                    ORDER BY created_at DESC
                    """
                )

                rows = cursor.fetchall()

            requests_list = [
                {
                    "id": str(row[0]),
                    "full_name": row[1],
                    "created_at": row[2]
                }
                for row in rows
            ]

            return Response(
                requests_list,
                status=status.HTTP_200_OK
            )

        except Exception:
            return Response(
                {"error": "Could not load host requests."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    # POST: Approve one host request.
    user_id = request.data.get("user_id")

    if not user_id:
        return Response(
            {"error": "User ID is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE public.profiles
                SET role = 'host',
                    approval_status = 'approved'
                WHERE id = %s
                AND role = 'pending_host'
                AND approval_status = 'pending'
                RETURNING id
                """,
                [user_id],
            )

            approved_user = cursor.fetchone()

        if not approved_user:
            return Response(
                {"error": "Host request not found or already processed."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            {"message": "Host approved successfully!"},
            status=status.HTTP_200_OK
        )

    except Exception:
        return Response(
            {"error": "Could not approve this host."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
