#ifndef JWT_HELPER_H
#define JWT_HELPER_H

#include <QHttpServerRequest>
#include <QJsonObject>
#include <QString>

class jwt_helper
{
public:
    // Signs an HS256 (HMAC-SHA256) token valid for 24 hours.
    static QString generateJWT(int userId, const QString &email, const QString &role);

    // Returns the payload, or an empty object if the token is malformed,
    // has a bad signature or has expired.
    static QJsonObject validateJWT(const QString &token);

    // Reads "Authorization: Bearer <token>" (or a "token" header) from the request.
    static QString extractToken(const QHttpServerRequest &request);

    // extractToken + validateJWT. Empty object means "not authenticated".
    static QJsonObject authenticate(const QHttpServerRequest &request);

    // Teachers and admins may manage shared content such as calendar events.
    static bool isStaff(const QJsonObject &payload);

private:
    static QByteArray secret();
};

#endif // JWT_HELPER_H
