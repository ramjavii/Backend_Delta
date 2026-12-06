#include "achievements_routes.h"

#include "jwt_helper.h"
#include "response_utils.h"

#include <QDateTime>
#include <QJsonArray>
#include <QJsonObject>
#include <QSqlDatabase>
#include <QSqlError>
#include <QSqlQuery>
#include <QtGlobal>

namespace {

struct UserStats
{
    int level = 1;
    int xpPoints = 0;
    int problemsSolved = 0;
    int streak = 0;
    int forumContributions = 0;
    int easy = 0;
    int medium = 0;
    int hard = 0;
    int topics = 0;
};

struct Definition
{
    const char *id;
    const char *name;
    const char *description;
    const char *icon;
    const char *tier;
    int required;
    int UserStats::*metric;
};

const char *tierColor(const QString &tier)
{
    if (tier == "Uncommon") return "#22c55e";
    if (tier == "Rare") return "#3b82f6";
    if (tier == "Epic") return "#a855f7";
    if (tier == "Legendary") return "#f59e0b";
    return "#9ca3af"; // Common
}

const Definition kDefinitions[] = {
    {"first_step", "First Step", "Solve your first problem", "\U0001F476", "Common", 1, &UserStats::problemsSolved},
    {"warming_up", "Warming Up", "Solve 10 problems", "\U0001F525", "Common", 10, &UserStats::problemsSolved},
    {"problem_solver", "Problem Solver", "Solve 50 problems", "\U0001F9E0", "Rare", 50, &UserStats::problemsSolved},
    {"centurion", "Centurion", "Solve 100 problems", "\U0001F4AF", "Epic", 100, &UserStats::problemsSolved},
    {"tough_nut", "Tough Nut", "Solve 5 hard problems", "\U0001F4AA", "Rare", 5, &UserStats::hard},
    {"well_rounded", "Well Rounded", "Solve problems in 5 different topics", "\U0001F9ED", "Uncommon", 5, &UserStats::topics},
    {"level_5", "Rising Star", "Reach level 5", "⭐", "Uncommon", 5, &UserStats::level},
    {"level_10", "Scholar", "Reach level 10", "\U0001F393", "Rare", 10, &UserStats::level},
    {"level_25", "Mathemagician", "Reach level 25", "\U0001F9D9", "Legendary", 25, &UserStats::level},
    {"week_streak", "Week Warrior", "Keep a 7-day streak", "\U0001F4C5", "Uncommon", 7, &UserStats::streak},
    {"month_streak", "Unstoppable", "Keep a 30-day streak", "\U0001F680", "Epic", 30, &UserStats::streak},
    {"helper", "Helping Hand", "Write 10 forum posts or replies", "\U0001F91D", "Uncommon", 10, &UserStats::forumContributions},
};

// Overall tier from level, shown next to the user's name
QPair<QString, QString> overallTier(int level)
{
    if (level >= 30) return {"Diamond", "#38bdf8"};
    if (level >= 20) return {"Platinum", "#a5f3fc"};
    if (level >= 12) return {"Gold", "#facc15"};
    if (level >= 7) return {"Silver", "#cbd5e1"};
    if (level >= 3) return {"Bronze", "#d97706"};
    return {"Iron", "#8b8b8b"};
}

bool loadStats(int userId, UserStats &s)
{
    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    q.prepare("SELECT level, xpPoints, streak FROM users WHERE id = ?");
    q.addBindValue(userId);
    if (!q.exec() || !q.next())
        return false;
    s.level = q.value(0).toInt();
    s.xpPoints = q.value(1).toInt();
    s.streak = q.value(2).toInt();

    QSqlQuery solved(db);
    solved.prepare("SELECT COUNT(*), "
                   "SUM(lower(p.difficulty) = 'easy'), SUM(lower(p.difficulty) = 'medium'), "
                   "SUM(lower(p.difficulty) IN ('hard', 'expert')), COUNT(DISTINCT p.topic) "
                   "FROM (SELECT DISTINCT problemId FROM problem_attempts WHERE userId = ? AND correct = 1) a "
                   "JOIN problems p ON p.id = a.problemId");
    solved.addBindValue(userId);
    if (solved.exec() && solved.next()) {
        s.problemsSolved = solved.value(0).toInt();
        s.easy = solved.value(1).toInt();
        s.medium = solved.value(2).toInt();
        s.hard = solved.value(3).toInt();
        s.topics = solved.value(4).toInt();
    }

    QSqlQuery forum(db);
    forum.prepare("SELECT (SELECT COUNT(*) FROM forum_posts WHERE authorId = :id) + "
                  "(SELECT COUNT(*) FROM forum_comments WHERE authorId = :id)");
    forum.bindValue(":id", userId);
    if (forum.exec() && forum.next())
        s.forumContributions = forum.value(0).toInt();
    return true;
}

} // namespace

void AchievementsRoutes::setupRoutes(QHttpServer *server)
{
    server->route("/achievements/user/<arg>", QHttpServerRequest::Method::Get,
                  [](const QString &id, const QHttpServerRequest &req) { return getUserAchievements(req, id); });
    server->route("/achievements/check/<arg>", QHttpServerRequest::Method::Post,
                  [](const QString &id, const QHttpServerRequest &req) { return checkAchievements(req, id); });
}

QHttpServerResponse AchievementsRoutes::getUserAchievements(const QHttpServerRequest &request, const QString &id)
{
    if (jwt_helper::authenticate(request).isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    bool ok = false;
    const int userId = id.toInt(&ok);
    UserStats stats;
    if (!ok || userId <= 0 || !loadStats(userId, stats))
        return createCorsResponse("User not found", QHttpServerResponse::StatusCode::NotFound);

    QJsonArray achievements;
    int unlocked = 0;
    for (const Definition &d : kDefinitions) {
        const int current = stats.*(d.metric);
        const bool done = current >= d.required;
        unlocked += done ? 1 : 0;

        QJsonObject a;
        a["id"] = d.id;
        a["name"] = QString::fromUtf8(d.name);
        a["title"] = QString::fromUtf8(d.name);
        a["description"] = QString::fromUtf8(d.description);
        a["icon"] = QString::fromUtf8(d.icon);
        a["tier"] = d.tier;
        a["tierColor"] = tierColor(d.tier);
        a["requiredValue"] = d.required;
        a["currentValue"] = current;
        a["unlocked"] = done;
        a["progress"] = qMin(100, qRound(100.0 * current / d.required));
        achievements.append(a);
    }

    const auto tier = overallTier(stats.level);
    QJsonObject statsJson;
    statsJson["level"] = stats.level;
    statsJson["xpPoints"] = stats.xpPoints;
    statsJson["problemsSolved"] = stats.problemsSolved;
    statsJson["streak"] = stats.streak;
    statsJson["forumContributions"] = stats.forumContributions;
    statsJson["hardProblems"] = stats.hard;
    statsJson["mediumProblems"] = stats.medium;
    statsJson["easyProblems"] = stats.easy;

    QJsonObject body;
    body["userId"] = userId;
    body["achievements"] = achievements;
    body["totalUnlocked"] = unlocked;
    body["tier"] = tier.first;
    body["tierColor"] = tier.second;
    body["stats"] = statsJson;
    return createCorsResponse(body, QHttpServerResponse::StatusCode::Ok);
}

QHttpServerResponse AchievementsRoutes::checkAchievements(const QHttpServerRequest &request, const QString &id)
{
    if (jwt_helper::authenticate(request).isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    // Achievements are computed live, so there is never anything pending to unlock.
    QJsonObject body;
    body["userId"] = id.toInt();
    body["newAchievements"] = QJsonArray();
    body["message"] = "Achievements are up to date";
    body["timestamp"] = QDateTime::currentDateTimeUtc().toString(Qt::ISODate);
    return createCorsResponse(body, QHttpServerResponse::StatusCode::Ok);
}
