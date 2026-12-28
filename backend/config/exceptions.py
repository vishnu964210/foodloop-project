from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict):
        if "detail" in data:
            message = str(data["detail"])
            details = None
        else:
            first_key = next(iter(data), None)
            first_val = data[first_key] if first_key else "Validation error."
            if isinstance(first_val, list) and first_val:
                message = f"{first_key}: {first_val[0]}" if first_key != "non_field_errors" else str(first_val[0])
            else:
                message = str(first_val)
            details = data
    elif isinstance(data, list) and data:
        message = str(data[0])
        details = data
    else:
        message = str(data)
        details = None

    response.data = {
        "error": message,
        "status_code": response.status_code,
    }
    if details is not None:
        response.data["details"] = details
    return response
