#include "jwt_helper.h"

#include <QByteArray>
#include <QDateTime>
#include <QDebug>
#include <QJsonDocument>
#include <QMessageAuthenticationCode>
#include <QRandomGenerator>
#include <QStringList>

namespace {
// Constant-time comparison so signature checks don't leak timing information.
bool constantTimeEquals(const QByteArray &a, const QByteArray &b)
{
    if (a.size() != b.size())
        return false;
    unsigned char diff = 0;
    for (qsizetype i = 0; i < a.size(); ++i)
        diff |= static_cast<unsigned char>(a[i]) ^ static_cast<unsigned char>(b[i]);
    return diff == 0;
}

QByteArray sign(const QByteArray &data, const QByteArray &key)
{
    return QMessageAuthenticationCode::hash(data, key, QCryptographicHash::Sha256)
        .toBase64(QByteArray::Base64UrlEncoding | QByteArray::OmitTrailingEquals);
}

QByteArray b64url(const QByteArray &raw)
{
    return raw.toBase64(QByteArray::Base64UrlEncoding | QByteArray::OmitTrailingEquals);
}
} // namespace

QByteArray jwt_helper::secret()
{
    // Read once. Set DELTA_JWT_SECRET in production; otherwise a random
    // per-process secret is used (tokens are invalidated on restart).
    static const QByteArray key = [] {
        QByteArray fromEnv = qgetenv("DELTA_JWT_SECRET");
        if (fromEnv.size() >= 32)
            return fromEnv;
        if (!fromEnv.isEmpty())
            qWarning() << "DELTA_JWT_SECRET is shorter than 32 bytes; ignoring it.";
        qWarning() << "DELTA_JWT_SECRET not set - using a random secret for this run."
                   << "Sessions will not survive a server restart.";
        QByteArray random(32, Qt::Uninitialized);
        for (qsizetype i = 0; i < random.size(); ++i)
            random[i] = static_cast<char>(QRandomGenerator::system()->bounded(256));
        return random;
    }();
    return key;
}

QString jwt_helper::generateJWT(int userId, const QString &email, const QString &role)
{
    QJsonObject header;
    header["alg"] = "HS256";
    header["typ"] = "JWT";

    const qint64 now = QDateTime::currentSecsSinceEpoch();
    QJsonObject payload;
    payload["userId"] = userId;
    payload["email"] = email;
    payload["role"] = role;
    payload["iat"] = now;
    payload["exp"] = now + (24 * 60 * 60);

    const QByteArray data = b64url(QJsonDocument(header).toJson(QJsonDocument::Compact)) + "."
                            + b64url(QJsonDocument(payload).toJson(QJsonDocument::Compact));
    return QString::fromLatin1(data + "." + sign(data, secret()));
}

QJsonObject jwt_helper::validateJWT(const QString &token)
{
    const QList<QByteArray> parts = token.toLatin1().split('.');
    if (parts.size() != 3)
        return {};

    const QByteArray data = parts[0] + "." + parts[1];
    if (!constantTimeEquals(parts[2], sign(data, secret())))
        return {};

    const QJsonObject header = QJsonDocument::fromJson(
                                   QByteArray::fromBase64(parts[0], QByteArray::Base64UrlEncoding))
                                   .object();
    if (header.value("alg").toString() != "HS256")
        return {};

    const QJsonObject payload = QJsonDocument::fromJson(
                                    QByteArray::fromBase64(parts[1], QByteArray::Base64UrlEncoding))
                                    .object();
    if (payload.value("exp").toInteger() < QDateTime::currentSecsSinceEpoch())
        return {};
    if (payload.value("userId").toInt() <= 0)
        return {};

    return payload;
}

QString jwt_helper::extractToken(const QHttpServerRequest &request)
{
    QString authHeader = request.value("Authorization");
    if (authHeader.isEmpty())
        authHeader = request.value("authorization");
    if (authHeader.startsWith("Bearer ", Qt::CaseInsensitive))
        return authHeader.mid(7).trimmed();
    return request.value("token");
}

QJsonObject jwt_helper::authenticate(const QHttpServerRequest &request)
{
    const QString token = extractToken(request);
    return token.isEmpty() ? QJsonObject() : validateJWT(token);
}

bool jwt_helper::isStaff(const QJsonObject &payload)
{
    const QString role = payload.value("role").toString().toLower();
    return role == "teacher" || role == "admin";
}
