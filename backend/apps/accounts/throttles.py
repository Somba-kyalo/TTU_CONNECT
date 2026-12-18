from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class AuthBurstThrottle(AnonRateThrottle):
    scope = "auth_burst"


class ContentCreateThrottle(UserRateThrottle):
    scope = "content_create"
