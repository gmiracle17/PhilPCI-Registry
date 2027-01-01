"""Built-in accounts that are restored if they are deleted, disabled or changed.

WARNING: these passwords are the same on every installation. Set
DEFAULT_ACCOUNTS_ENABLED = False in config/settings.py before real patient data is used.
"""
from django.conf import settings
from django.contrib.auth import get_user_model

DEFAULT_ACCOUNTS = {
    # username: (password, is_admin)
    "Admin": ("Admin@1234", True),
    "User": ("User@1234", False),
}


def is_default_account(username):
    return settings.DEFAULT_ACCOUNTS_ENABLED and username in DEFAULT_ACCOUNTS


def ensure_default_account(username):
    if not is_default_account(username):
        return
    password, is_admin = DEFAULT_ACCOUNTS[username]
    user, _ = get_user_model().objects.get_or_create(username=username)
    if user.check_password(password) and user.is_active and user.is_staff == is_admin and user.is_superuser == is_admin:
        return
    user.set_password(password)
    user.is_active = True
    user.is_staff = user.is_superuser = is_admin
    user.save()


def ensure_default_accounts():
    for username in DEFAULT_ACCOUNTS:
        ensure_default_account(username)
