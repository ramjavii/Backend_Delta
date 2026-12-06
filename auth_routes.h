#ifndef AUTH_ROUTES_H
#define AUTH_ROUTES_H
#include <QHttpServer>
#include <QDebug>
#include "response_utils.h"
#include "database_manager.h"  // Si usas singleton, sino elimina
#include "jwt_helper.h"        // Para JWTHelper::generateJWT y validateJWT
#include <QJsonDocument>
#include <QJsonObject>
#include <QSqlQuery>
#include <QSqlError>
#include <QDateTime>
#include <QDebug>
#include <QRegularExpression>
#include <QString>
#include <QCryptographicHash>
#include <QPasswordDigestor>
#include <QStringList>
#include <QRandomGenerator>

class AuthRoutes {
public:
    static void setupRoutes(QHttpServer* server);
    static QHttpServerResponse login(const QHttpServerRequest &request);
    static QHttpServerResponse registerUser(const QHttpServerRequest &request);
    static QHttpServerResponse logout(const QHttpServerRequest &request);
    static QHttpServerResponse getCurrentUser(const QHttpServerRequest &request);

private:
    // Función para validar formato de email
    static bool isValidEmail(const QString& email);

    // Funciones para manejo de contraseñas
    static QString generateSalt();
    static QString hashPassword(const QString& password, const QString& salt);
    static bool verifyPassword(const QString& password, const QString& hashedPassword, const QString& salt);
    static bool isLegacyHash(const QString& hashedPassword);
};

// Implementación inline de las funciones de seguridad
inline bool AuthRoutes::isValidEmail(const QString& email) {
    // Patrón regex para validar emails
    QRegularExpression emailRegex(
        R"(^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$)"
        );

    return emailRegex.match(email).hasMatch();
}

inline QString AuthRoutes::generateSalt() {
    // 16 random bytes from the system CSPRNG
    QByteArray saltBytes(16, Qt::Uninitialized);
    for (int i = 0; i < saltBytes.size(); ++i) {
        saltBytes[i] = static_cast<char>(QRandomGenerator::system()->bounded(256));
    }
    return saltBytes.toHex();
}

// New hashes are stored as "pbkdf2$<iterations>$<hex>" (PBKDF2-HMAC-SHA256).
inline QString AuthRoutes::hashPassword(const QString& password, const QString& salt) {
    constexpr int iterations = 120000;
    const QByteArray key = QPasswordDigestor::deriveKeyPbkdf2(
        QCryptographicHash::Sha256, password.toUtf8(), salt.toUtf8(), iterations, 32);
    return QStringLiteral("pbkdf2$%1$%2").arg(iterations).arg(QString::fromLatin1(key.toHex()));
}

inline bool AuthRoutes::isLegacyHash(const QString& hashedPassword) {
    return !hashedPassword.startsWith(QStringLiteral("pbkdf2$"));
}

inline bool AuthRoutes::verifyPassword(const QString& password, const QString& hashedPassword, const QString& salt) {
    QByteArray computed;
    if (isLegacyHash(hashedPassword)) {
        // Accounts created before the PBKDF2 upgrade: SHA-256(password + salt)
        computed = QCryptographicHash::hash((password + salt).toUtf8(), QCryptographicHash::Sha256).toHex();
    } else {
        const QStringList parts = hashedPassword.split('$');
        bool ok = false;
        const int iterations = parts.value(1).toInt(&ok);
        if (parts.size() != 3 || !ok || iterations <= 0)
            return false;
        const QByteArray key = QPasswordDigestor::deriveKeyPbkdf2(
            QCryptographicHash::Sha256, password.toUtf8(), salt.toUtf8(), iterations, 32);
        computed = QStringLiteral("pbkdf2$%1$%2").arg(iterations).arg(QString::fromLatin1(key.toHex())).toUtf8();
    }
    const QByteArray expected = hashedPassword.toUtf8();
    if (computed.size() != expected.size())
        return false;
    unsigned char diff = 0;
    for (qsizetype i = 0; i < computed.size(); ++i)
        diff |= static_cast<unsigned char>(computed[i]) ^ static_cast<unsigned char>(expected[i]);
    return diff == 0;
}

#endif // AUTH_ROUTES_H
