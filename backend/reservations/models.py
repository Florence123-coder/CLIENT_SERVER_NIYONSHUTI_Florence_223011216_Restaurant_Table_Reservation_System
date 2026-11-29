
from django.db import models
from django.core.validators import MinValueValidator


class RestaurantTable(models.Model):
    table_number = models.CharField(
        max_length=20,
        unique=True,
        null=False,
        blank=False
    )

    capacity = models.PositiveIntegerField(
        null=False,
        validators=[MinValueValidator(1)]
    )

    is_available = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(capacity__gte=1),
                name="table_capacity_at_least_one"
            )
        ]

    def __str__(self):
        return f"Table {self.table_number}"


class Reservation(models.Model):

    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Confirmed', 'Confirmed'),
        ('Rejected', 'Rejected'),
        ('Completed', 'Completed'),
    ]

    customer_name = models.CharField(
        max_length=100,
        null=False,
        blank=False
    )

    customer_email = models.EmailField(
        null=False,
        blank=False
    )

    table = models.ForeignKey(
        RestaurantTable,
        on_delete=models.CASCADE,
        related_name='reservations',
        null=False
    )

    reservation_date = models.DateField(null=False)

    reservation_time = models.TimeField(null=False)

    number_of_guests = models.PositiveIntegerField(
        null=False,
        validators=[MinValueValidator(1)]
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='Pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.UUIDField(
    null=True,
    blank=True,
    db_index=True
)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(number_of_guests__gte=1),
                name="reservation_guests_at_least_one"
            )
        ]

    def __str__(self):
        return (
            f"{self.customer_name} - "
            f"Table {self.table.table_number}"
        )
