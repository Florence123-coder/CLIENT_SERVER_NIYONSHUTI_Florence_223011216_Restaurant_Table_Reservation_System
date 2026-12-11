
from django.urls import path
from . import views

urlpatterns = [

    # Existing HTML reservation page
    path(
        "reservation/",
        views.make_reservation,
        name="make_reservation"
    ),

    # Restaurant tables: GET and POST
    path(
        "api/tables/",
        views.api_tables,
        name="api_tables"
    ),

    # Reservations: GET and POST
    path(
        "api/reservations/",
        views.api_reservations,
        name="api_reservations"
    ),

    # Individual reservation: GET, PATCH and DELETE
    path(
        "api/reservations/<int:pk>/",
        views.api_reservation_detail,
        name="api_reservation_detail"
    ),

    # Analytics: reservations per night
    path(
        "api/analytics/reservations-per-night/",
        views.reservations_per_night,
        name="reservations_per_night"
    ),
        # Host approval: admin only
    path(
        "api/host-requests/",
        views.host_requests,
        name="host_requests"
    ),
]

