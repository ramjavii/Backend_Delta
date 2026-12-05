#include "api.h"
#include "achievements_routes.h"
#include "auth_routes.h"
#include "calendar_routes.h"
#include "dashboard_routes.h"
#include "exams_routes.h"
#include "forum_routes.h"
#include "notebooks_routes.h"
#include "problems_routes.h"
#include "ranking_routes.h"
#include "response_utils.h"
#include "visualizations_routes.h"

#include <QDebug>
#include <QHostAddress>
#include <QHttpServerResponse>
#include <QtGlobal>

// Constructor con la configuración y arranque del servidor
API::API(QObject *parent)
    : QObject(parent)
{
    m_httpServer = new QHttpServer(this);
    m_tcpServer = new QTcpServer(this);

    // Ruta OPTIONS para CORS general
    m_httpServer
        ->route("/<QString>", QHttpServerRequest::Method::Options, [](const QHttpServerRequest &) {
            QHttpServerResponse response(QHttpServerResponse::StatusCode::Ok);
            addCorsHeaders(response);
            return response;
        });

    // Preflight for nested paths (e.g. /achievements/user/1) not covered by module routes
    m_httpServer->route("/<arg>/<arg>", QHttpServerRequest::Method::Options,
                        [](const QString &, const QString &, const QHttpServerRequest &) {
                            QHttpServerResponse response(QHttpServerResponse::StatusCode::Ok);
                            addCorsHeaders(response);
                            return response;
                        });
    m_httpServer->route("/<arg>/<arg>/<arg>", QHttpServerRequest::Method::Options,
                        [](const QString &, const QString &, const QString &, const QHttpServerRequest &) {
                            QHttpServerResponse response(QHttpServerResponse::StatusCode::Ok);
                            addCorsHeaders(response);
                            return response;
                        });
    m_httpServer->route("/<arg>/<arg>/<arg>/<arg>", QHttpServerRequest::Method::Options,
                        [](const QString &, const QString &, const QString &, const QString &,
                           const QHttpServerRequest &) {
                            QHttpServerResponse response(QHttpServerResponse::StatusCode::Ok);
                            addCorsHeaders(response);
                            return response;
                        });

    // Ruta /health
    m_httpServer->route("/health", QHttpServerRequest::Method::Get, []() {
        QJsonObject json;
        json["status"] = "OK";
        json["message"] = "Server is running";

        // Create the CORS response and send it using the responder
        return createCorsResponse(json);
    });

    // Configurar rutas de módulos
    AuthRoutes::setupRoutes(m_httpServer);
    AchievementsRoutes::setupRoutes(m_httpServer);
    DashboardRoutes::setupRoutes(m_httpServer);
    CalendarRoutes::setupRoutes(m_httpServer);
    ProblemsRoutes::setupRoutes(m_httpServer);
    ForumRoutes::setupRoutes(m_httpServer);
    VisualizationsRoutes::setupRoutes(m_httpServer);
    ExamsRoutes::setupRoutes(m_httpServer);
    RankingRoutes::setupRoutes(m_httpServer);
    NotebooksRoutes::setupRoutes(m_httpServer);

    // Listen on DELTA_PORT (default 8080)
    bool portOk = false;
    quint16 port = qEnvironmentVariableIntValue("DELTA_PORT", &portOk);
    if (!portOk || port == 0)
        port = 8080;

    if (!m_tcpServer->listen(QHostAddress::Any, port)) {
        qCritical() << "Failed to start server on port" << port << ":" << m_tcpServer->errorString();
        return;
    }

    // Bind HTTP server to TCP server (bind() returns bool only since Qt 6.8)
#if QT_VERSION >= QT_VERSION_CHECK(6, 8, 0)
    if (!m_httpServer->bind(m_tcpServer)) {
        qCritical() << "Failed to bind HTTP server to TCP server";
        return;
    }
#else
    m_httpServer->bind(m_tcpServer);
#endif

    qDebug() << "Server listening on port" << m_tcpServer->serverPort();
}
