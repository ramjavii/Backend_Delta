#include "response_utils.h"

#include <QtGlobal>
#if QT_VERSION >= QT_VERSION_CHECK(6, 8, 0)
#include <QHttpHeaders>
#endif

void addResponseHeader(QHttpServerResponse &response, const QByteArray &name, const QByteArray &value)
{
#if QT_VERSION >= QT_VERSION_CHECK(6, 8, 0)
    QHttpHeaders headers = response.headers();
    headers.replaceOrAppend(QAnyStringView(name), QAnyStringView(value));
    response.setHeaders(std::move(headers));
#else
    response.setHeader(name, value);
#endif
}

void addCorsHeaders(QHttpServerResponse &response)
{
    addResponseHeader(response, "Access-Control-Allow-Origin", "*");
    addResponseHeader(response, "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    addResponseHeader(response, "Access-Control-Allow-Headers", "Content-Type, Authorization");
    addResponseHeader(response, "Access-Control-Max-Age", "86400");
}

namespace {
bool isError(QHttpServerResponse::StatusCode status)
{
    return static_cast<int>(status) >= 400;
}
} // namespace

QHttpServerResponse createErrorResponse(const QString &message, QHttpServerResponse::StatusCode status)
{
    QJsonObject body;
    body["error"] = message;
    body["message"] = message;
    body["success"] = false;
    QHttpServerResponse response(body, status);
    addCorsHeaders(response);
    return response;
}

QHttpServerResponse createCorsResponse(const QString &content, QHttpServerResponse::StatusCode status)
{
    if (isError(status))
        return createErrorResponse(content, status);

    QHttpServerResponse response(content, status);
    addCorsHeaders(response);
    return response;
}

QHttpServerResponse createCorsResponse(const QJsonObject &content, QHttpServerResponse::StatusCode status)
{
    QJsonObject body = content;
    // Error objects that only carry "message" also get an "error" key for the frontend.
    if (isError(status) && !body.contains("error") && body.contains("message"))
        body["error"] = body.value("message");

    QHttpServerResponse response(body, status);
    addCorsHeaders(response);
    return response;
}

QHttpServerResponse createCorsResponse(const QJsonArray &content, QHttpServerResponse::StatusCode status)
{
    QHttpServerResponse response(content, status);
    addCorsHeaders(response);
    return response;
}
