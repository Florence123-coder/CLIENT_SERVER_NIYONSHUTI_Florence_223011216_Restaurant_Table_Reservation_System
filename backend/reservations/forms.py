
from django import forms
from .models import Reservation


class ReservationForm(forms.ModelForm):

    number_of_guests = forms.TypedChoiceField(
        choices=[(i, str(i)) for i in range(1, 11)],
        coerce=int,
        label="Number of Guests"
    )

    class Meta:
        model = Reservation
        fields = [
            'customer_name',
            'customer_email',
            'table',
            'reservation_date',
            'reservation_time',
            'number_of_guests',
        ]

    def clean(self):
        cleaned_data = super().clean()

        table = cleaned_data.get('table')
        guests = cleaned_data.get('number_of_guests')

        if table and guests and guests > table.capacity:
            self.add_error(
                'number_of_guests',
                f'This table can accommodate only {table.capacity} guests.'
            )

        return cleaned_data
