#ifndef RESPONSE_UTILS_H
#define RESPONSE_UTILS_H

#include <QByteArray>
#include <QHttpServerResponse>
#include <QJsonArray>
#include <QJsonObject>
#include <QString>

// Adds a single header in a way that works with both the Qt 6.4-6.7
// (setHeader/addHeader) and Qt 6.8+ (QHttpHeaders) QHttpServer APIs.
void addResponseHeader(QHttpServerResponse &response, const QByteArray &name, const QByteArray &value);

// Adds the standard CORS headers used by every endpoint.
void addCorsHeaders(QHttpServerResponse &response);

// For a status >= 400 the message is wrapped as {"error": "...", "success": false}
// so the frontend can always parse error bodies as JSON.
QHttpServerResponse createCorsResponse(
    const QString &content,
    QHttpServerResponse::StatusCode status = QHttpServerResponse::StatusCode::Ok);
QHttpServerResponse createCorsResponse(
    const QJsonObject &content,
    QHttpServerResponse::StatusCode status = QHttpServerResponse::StatusCode::Ok);
QHttpServerResponse createCorsResponse(
    const QJsonArray &content,
    QHttpServerResponse::StatusCode status = QHttpServerResponse::StatusCode::Ok);

// Convenience for error responses: {"error": message, "success": false}
QHttpServerResponse createErrorResponse(const QString &message, QHttpServerResponse::StatusCode status);

#endif // RESPONSE_UTILS_H
