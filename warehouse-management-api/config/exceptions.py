from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    data = response.data
    if isinstance(data, dict) and "detail" in data:
        return response

    if isinstance(data, list):
        response.data = {"detail": data[0] if data else "Invalid request.", "errors": data}
        return response

    if isinstance(data, dict):
        first_message = None
        for value in data.values():
            if isinstance(value, list) and value:
                first_message = str(value[0])
                break
            if isinstance(value, str):
                first_message = value
                break
        response.data = {
            "detail": first_message or "Invalid request.",
            "errors": data,
        }
    return response
