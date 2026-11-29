
import requests

from django.conf import settings
from django.db import connection

from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.authentication import get_authorization_header


class SupabaseUser:
    def __init__(self, user_id, email, role):
        self.id = user_id
        self.email = email
        self.role = role
        self.username = email or user_id

        self.is_authenticated = True
        self.is_anonymous = False
        self.is_active = True

        # A host has the same staff-level access
        # as the previous Django staff restriction.
        self.is_staff = role == "host"
        self.is_superuser = False


class SupabaseAuthentication(BaseAuthentication):

    def authenticate(self, request):

        auth_header = get_authorization_header(request).split()

        # Allow requests without a token.
        if not auth_header:
            return None

        if len(auth_header) != 2 or auth_header[0].lower() != b"bearer":
            raise AuthenticationFailed(
                "Invalid authorization header. Use Bearer token."
            )

        token = auth_header[1].decode("utf-8")

        supabase_url = settings.SUPABASE_URL
        publishable_key = settings.SUPABASE_PUBLISHABLE_KEY

        # Verify the access token with Supabase Auth.
        try:
            response = requests.get(
                f"{supabase_url}/auth/v1/user",
                headers={
                    "apikey": publishable_key,
                    "Authorization": f"Bearer {token}",
                },
                timeout=10,
            )

        except requests.RequestException:
            raise AuthenticationFailed(
                "Could not connect to Supabase authentication."
            )

        if response.status_code != 200:
            raise AuthenticationFailed(
                "Invalid or expired Supabase access token."
            )

        try:
            user_data = response.json()
            user_id = user_data["id"]
            email = user_data.get("email", "")

        except (ValueError, KeyError, TypeError):
            raise AuthenticationFailed(
                "Invalid user information returned by Supabase."
            )

        # Retrieve the user's role from the profiles table.
        try:
            with connection.cursor() as cursor:
                cursor.execute(
                    """
                    SELECT role
                    FROM public.profiles
                    WHERE id = %s
                    """,
                    [user_id],
                )

                profile = cursor.fetchone()

        except Exception:
            raise AuthenticationFailed(
                "Could not retrieve the user's profile."
            )

        # A user without a profile receives guest access.
        role = profile[0] if profile else "guest"

        if role not in ("guest", "host"):
            raise AuthenticationFailed("Invalid user role.")

        user = SupabaseUser(user_id, email, role)

        return (user, token)
