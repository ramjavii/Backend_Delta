#include "dashboard_routes.h"

#include "jwt_helper.h"

#include <QDate>
#include <QDateTime>
#include <QHash>
#include <QJsonArray>
#include <QSqlDatabase>
#include <QSqlError>
#include <QSqlQuery>

namespace {
// Weekly targets shown on the dashboard (no per-user goals table yet)
constexpr int kTargetProblems = 15;
constexpr int kTargetHours = 10;
constexpr int kTargetConcepts = 5;
constexpr int kHeatmapDays = 84; // 12 weeks

QString iso(const QVariant &v)
{
    return v.toDateTime().toString(Qt::ISODate);
}
} // namespace

void DashboardRoutes::setupRoutes(QHttpServer *server)
{
    server->route("/dashboard/stats", QHttpServerRequest::Method::Options, [](const QHttpServerRequest &) {
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/dashboard/stats", QHttpServerRequest::Method::Get, [](const QHttpServerRequest &req) {
        return DashboardRoutes::getStats(req);
    });
}

QHttpServerResponse DashboardRoutes::getStats(const QHttpServerRequest &request)
{
    const QJsonObject auth = jwt_helper::authenticate(request);
    if (auth.isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);
    const int userId = auth.value("userId").toInt();

    QSqlDatabase db = QSqlDatabase::database();
    const QDate today = QDate::currentDate();
    // Week starts on Monday
    const QDate weekStart = today.addDays(1 - today.dayOfWeek());

    // ---- Weekly progress -------------------------------------------------
    QSqlQuery week(db);
    week.prepare("SELECT COUNT(DISTINCT a.problemId), COUNT(DISTINCT pr.topic), "
                 "COALESCE(SUM(pr.estimatedTime), 0) "
                 "FROM problem_attempts a JOIN problems pr ON pr.id = a.problemId "
                 "WHERE a.userId = ? AND a.correct = 1 AND date(a.timestamp) >= date(?)");
    week.addBindValue(userId);
    week.addBindValue(weekStart.toString(Qt::ISODate));
    int solved = 0, concepts = 0, minutes = 0;
    if (week.exec() && week.next()) {
        solved = week.value(0).toInt();
        concepts = week.value(1).toInt();
        // estimatedTime is in minutes (same unit the problems list exposes)
        minutes = week.value(2).toInt();
    } else {
        qDebug() << "Dashboard weekly query error:" << week.lastError().text();
    }

    QJsonObject weekly;
    weekly["problemsSolved"] = solved;
    weekly["studyHours"] = qRound(minutes / 6.0) / 10.0; // one decimal place
    weekly["conceptsMastered"] = concepts;
    weekly["targetProblems"] = kTargetProblems;
    weekly["targetHours"] = kTargetHours;
    weekly["targetConcepts"] = kTargetConcepts;

    // ---- Upcoming deadlines (next 7 days) --------------------------------
    QSqlQuery events(db);
    events.prepare("SELECT id, title, description, eventType, startTime, endTime, priority, color "
                   "FROM calendar WHERE endTime >= ? AND startTime <= ? ORDER BY startTime LIMIT 5");
    const QDateTime now = QDateTime::currentDateTime();
    events.addBindValue(now);
    events.addBindValue(now.addDays(7));
    QJsonArray deadlines;
    if (events.exec()) {
        while (events.next()) {
            QJsonObject e;
            e["id"] = events.value("id").toInt();
            e["title"] = events.value("title").toString();
            e["description"] = events.value("description").toString();
            e["eventType"] = events.value("eventType").toString();
            e["startTime"] = iso(events.value("startTime"));
            e["endTime"] = iso(events.value("endTime"));
            e["priority"] = events.value("priority").toString();
            e["color"] = events.value("color").toString();
            deadlines.append(e);
        }
    } else {
        qDebug() << "Dashboard events query error:" << events.lastError().text();
    }

    // ---- Recommended problems: not yet solved, easiest first -------------
    QSqlQuery rec(db);
    rec.prepare("SELECT id, title, difficulty, topic, pointValue, xpValue, estimatedTime FROM problems p "
                "WHERE NOT EXISTS (SELECT 1 FROM problem_attempts a WHERE a.problemId = p.id "
                "                  AND a.userId = ? AND a.correct = 1) "
                "ORDER BY CASE lower(difficulty) WHEN 'easy' THEN 0 WHEN 'medium' THEN 1 "
                "         WHEN 'hard' THEN 2 ELSE 3 END, RANDOM() LIMIT 3");
    rec.addBindValue(userId);
    QJsonArray recommended;
    if (rec.exec()) {
        while (rec.next()) {
            QJsonObject p;
            p["id"] = rec.value("id").toInt();
            p["title"] = rec.value("title").toString();
            p["difficulty"] = rec.value("difficulty").toString();
            p["topic"] = rec.value("topic").toString();
            p["pointValue"] = rec.value("pointValue").toInt();
            p["xpValue"] = rec.value("xpValue").toInt();
            p["estimatedTime"] = rec.value("estimatedTime").toInt();
            recommended.append(p);
        }
    } else {
        qDebug() << "Dashboard recommendations query error:" << rec.lastError().text();
    }

    // Weekly goal derived from the problem target
    QJsonArray goals;
    {
        QJsonObject g;
        g["id"] = 1;
        g["title"] = QStringLiteral("Solve %1 problems this week").arg(kTargetProblems);
        g["description"] = QStringLiteral("Keep your streak going with steady practice.");
        g["targetValue"] = kTargetProblems;
        g["currentValue"] = solved;
        g["deadline"] = weekStart.addDays(6).toString(Qt::ISODate);
        g["type"] = "weekly";
        g["status"] = solved >= kTargetProblems ? "completed" : "active";
        goals.append(g);
    }

    QJsonObject focus;
    focus["upcomingDeadlines"] = deadlines;
    focus["recommendedProblems"] = recommended;
    focus["activeGoals"] = goals;

    // ---- Activity heatmap: attempts per day ------------------------------
    const QDate first = today.addDays(-(kHeatmapDays - 1));
    QHash<QString, int> perDay;
    QSqlQuery heat(db);
    heat.prepare("SELECT date(timestamp) AS d, COUNT(*) FROM problem_attempts "
                 "WHERE userId = ? AND date(timestamp) >= date(?) GROUP BY d");
    heat.addBindValue(userId);
    heat.addBindValue(first.toString(Qt::ISODate));
    if (heat.exec()) {
        while (heat.next())
            perDay.insert(heat.value(0).toString(), heat.value(1).toInt());
    } else {
        qDebug() << "Dashboard heatmap query error:" << heat.lastError().text();
    }

    QJsonArray dates, activities;
    for (QDate d = first; d <= today; d = d.addDays(1)) {
        const QString key = d.toString(Qt::ISODate);
        dates.append(key);
        activities.append(perDay.value(key, 0));
    }
    QJsonObject heatmap;
    heatmap["dates"] = dates;
    heatmap["activities"] = activities;

    QJsonObject body;
    body["weeklyProgress"] = weekly;
    body["todaysFocus"] = focus;
    body["performanceHeatmap"] = heatmap;
    return createCorsResponse(body, QHttpServerResponse::StatusCode::Ok);
}
