
from datetime import datetime, timedelta

from rest_framework import serializers
from .models import RestaurantTable, Reservation


class RestaurantTableSerializer(serializers.ModelSerializer):

    capacity = serializers.IntegerField(min_value=1)

    class Meta:
        model = RestaurantTable
        fields = '__all__'


class ReservationSerializer(serializers.ModelSerializer):

    number_of_guests = serializers.IntegerField(min_value=1)

    table_details = RestaurantTableSerializer(
        source='table',
        read_only=True
    )

    class Meta:
        model = Reservation
        fields = '__all__'
        read_only_fields = ['created_at', 'created_by']

    def get_fields(self):
        fields = super().get_fields()

        request = self.context.get('request')
        user = getattr(request, 'user', None)

        # Only hosts can change reservation status.
        if getattr(user, 'role', None) != 'host':
            fields['status'].read_only = True

        return fields

    def validate(self, data):

        instance = self.instance

        table = data.get(
            'table',
            instance.table if instance else None
        )

        guests = data.get(
            'number_of_guests',
            instance.number_of_guests if instance else None
        )

        reservation_date = data.get(
            'reservation_date',
            instance.reservation_date if instance else None
        )

        reservation_time = data.get(
            'reservation_time',
            instance.reservation_time if instance else None
        )

        # Rule 1: Check table capacity.
        if table and guests is not None:

            if guests > table.capacity:
                raise serializers.ValidationError({
                    'number_of_guests':
                    f'This table has only {table.capacity} seats. '
                    f'You cannot reserve it for {guests} guests.'
                })

        # Rule 2: Reservations must be at least 2 hours apart.
        if table and reservation_date and reservation_time:

            new_datetime = datetime.combine(
                reservation_date,
                reservation_time
            )

            existing_reservations = Reservation.objects.filter(
                table=table
            ).exclude(
                status='Rejected'
            )

            if instance:
                existing_reservations = existing_reservations.exclude(
                    pk=instance.pk
                )

            for reservation in existing_reservations:

                existing_datetime = datetime.combine(
                    reservation.reservation_date,
                    reservation.reservation_time
                )

                time_difference = abs(
                    new_datetime - existing_datetime
                )

                if time_difference < timedelta(hours=2):
                    raise serializers.ValidationError({
                        'reservation_time':
                        'This table already has a reservation '
                        'within the required 2-hour interval. '
                        'Please choose another time.'
                    })

        return data
