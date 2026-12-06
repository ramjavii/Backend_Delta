#ifndef ACHIEVEMENTS_ROUTES_H
#define ACHIEVEMENTS_ROUTES_H

#include <QHttpServer>
#include <QHttpServerRequest>
#include <QHttpServerResponse>

// Achievements are derived from a user's stats on every request, so there is
// no separate table to keep in sync.
class AchievementsRoutes
{
public:
    static void setupRoutes(QHttpServer *server);

private:
    // GET /achievements/user/{id}
    static QHttpServerResponse getUserAchievements(const QHttpServerRequest &request, const QString &id);
    // POST /achievements/check/{id} (kept for frontend compatibility)
    static QHttpServerResponse checkAchievements(const QHttpServerRequest &request, const QString &id);
};

#endif // ACHIEVEMENTS_ROUTES_H
