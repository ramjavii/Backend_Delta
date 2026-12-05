#include "database_manager.h"

database_manager &database_manager::instance()
{
    static database_manager instance;
    return instance;
}

QSqlDatabase &database_manager::database()
{
    return m_db;
}

database_manager::database_manager()
{
    m_db = QSqlDatabase::addDatabase("QSQLITE");
    // DELTA_DB_PATH lets deployments keep the database outside the working directory
    const QString dbPath = qEnvironmentVariable("DELTA_DB_PATH", QStringLiteral("delta.db"));
    m_db.setDatabaseName(dbPath);

    if (!m_db.open()) {
        qDebug() << "Failed to open database:" << m_db.lastError().text();
    } else {
        qDebug() << "Database opened successfully.";
    }

    QSqlQuery query(m_db);
    query.exec("PRAGMA foreign_keys = ON");

    // Create users table
    query.exec("CREATE TABLE IF NOT EXISTS users ("
               "id INTEGER PRIMARY KEY AUTOINCREMENT, "
               "username TEXT UNIQUE, "
               "email TEXT UNIQUE, "
               "password TEXT NOT NULL, "
               "salt TEXT NOT NULL,"
               "role TEXT DEFAULT 'student', "
               "coinBalance INTEGER DEFAULT 0, "
               "xpPoints INTEGER DEFAULT 0, "
               "level INTEGER DEFAULT 1, "
               "streak INTEGER DEFAULT 0, "
               "totalProblemsCompleted INTEGER DEFAULT 0, "
               "lastLoginDate DATETIME DEFAULT CURRENT_TIMESTAMP, "
               "joinDate DATETIME DEFAULT CURRENT_TIMESTAMP"
               ")");

    // Create calendar table
    query.exec("CREATE TABLE IF NOT EXISTS calendar ("
               "id INTEGER PRIMARY KEY AUTOINCREMENT,"
               "title VARCHAR(200) NOT NULL,"
               "description TEXT,"
               "eventType VARCHAR(50) NOT NULL,"
               "startTime TIMESTAMP NOT NULL,"
               "endTime TIMESTAMP NOT NULL,"
               "attendees TEXT DEFAULT '',"
               "priority VARCHAR(20) DEFAULT 'medium',"
               "color VARCHAR(7) DEFAULT '#3b82f6',"
               "createdBy INTEGER REFERENCES users(id),"
               "createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,"
               "updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
               ")");

    // Create problems table
    query.exec("CREATE TABLE IF NOT EXISTS problems ("
               "id INTEGER PRIMARY KEY AUTOINCREMENT,"
               "title VARCHAR(50) NOT NULL,"
               "description TEXT,"
               "difficulty VARCHAR(20) NOT NULL,"
               "topic VARCHAR(50) NOT NULL,"
               "pointValue INTEGER DEFAULT 10,"
               "xpValue INTEGER DEFAULT 25,"
               "estimatedTime INTEGER DEFAULT 180,"
               "tags TEXT DEFAULT '',"
               "concepts TEXT DEFAULT '',"
               "type TEXT DEFAULT '',"
               "timeLimit INTEGER DEFAULT 240,"
               "correctAnswer VARCHAR(200) DEFAULT '',"
               "explanation VARCHAR(200) DEFAULT '',"
               "createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
               ")");

    // Create user_activity_log table
    if (!query.exec("CREATE TABLE IF NOT EXISTS user_activity_log ("
                    "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                    "user_id INTEGER NOT NULL,"
                    "activity_type VARCHAR(50) NOT NULL,"
                    "details TEXT DEFAULT '',"
                    "points_earned INTEGER DEFAULT 0,"
                    "xp_earned INTEGER DEFAULT 0,"
                    "coins_earned INTEGER DEFAULT 0,"
                    "created_at DATETIME DEFAULT CURRENT_TIMESTAMP,"
                    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE"
                    ")")) {
        qDebug() << "Error creating user_activity_log table:" << query.lastError().text();
    } else {
        qDebug() << "user_activity_log table created successfully.";
    }

    // Create leaderboard_history table
    if (!query.exec("CREATE TABLE IF NOT EXISTS leaderboard_history ("
                    "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                    "user_id INTEGER NOT NULL,"
                    "rank_position INTEGER NOT NULL,"
                    "points INTEGER DEFAULT 0,"
                    "xp_points INTEGER DEFAULT 0,"
                    "problems_completed INTEGER DEFAULT 0,"
                    "timeframe VARCHAR(20) NOT NULL,"
                    "recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,"
                    "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE"
                    ")")) {
        qDebug() << "Error creating leaderboard_history table:" << query.lastError().text();
    } else {
        qDebug() << "leaderboard_history table created successfully.";
    }

    // Drop and recreate documents table
    query.exec("CREATE TABLE IF NOT EXISTS documents ("
               "id INTEGER PRIMARY KEY AUTOINCREMENT,"
               "title TEXT NOT NULL,"
               "description TEXT,"
               "subject TEXT,"
               "category TEXT,"
               "difficulty TEXT,"
               "topics TEXT,"
               "tags TEXT,"
               "prerequisites TEXT,"
               "filename TEXT NOT NULL,"
               "filedata TEXT,"
               "filesize INTEGER,"
               "pagecount INTEGER,"
               "ispublic BOOLEAN DEFAULT 0,"
               "isactive BOOLEAN DEFAULT 1,"
               "uploadedby INTEGER NOT NULL,"
               "uploadedat DATETIME DEFAULT CURRENT_TIMESTAMP,"
               "updatedat DATETIME DEFAULT CURRENT_TIMESTAMP,"
               "totaldownloads INTEGER DEFAULT 0,"
               "totalviews INTEGER DEFAULT 0,"
               "ratingcount INTEGER DEFAULT 0,"
               "averagerating REAL DEFAULT 0.0,"
               "filehash TEXT UNIQUE"
               ")");

    // Create problem_attempts table
    createProblemAttemptsTable();

    // Forum tables (+ default categories)
    createForumTables();
}

void database_manager::createForumTables()
{
    QSqlQuery query(m_db);

    const char *statements[] = {
        "CREATE TABLE IF NOT EXISTS forum_categories ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "name TEXT NOT NULL UNIQUE,"
        "description TEXT DEFAULT '',"
        "color TEXT DEFAULT '#f97316',"
        "icon TEXT DEFAULT '',"
        "sortOrder INTEGER DEFAULT 0)",

        "CREATE TABLE IF NOT EXISTS forum_posts ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "authorId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,"
        "categoryId INTEGER NOT NULL REFERENCES forum_categories(id),"
        "title TEXT NOT NULL,"
        "content TEXT NOT NULL,"
        "tags TEXT DEFAULT '',"
        "views INTEGER DEFAULT 0,"
        "isSticky INTEGER DEFAULT 0,"
        "isLocked INTEGER DEFAULT 0,"
        "acceptedAnswerId INTEGER,"
        "lastActivityAt DATETIME DEFAULT CURRENT_TIMESTAMP,"
        "createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,"
        "updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP)",

        "CREATE TABLE IF NOT EXISTS forum_comments ("
        "id INTEGER PRIMARY KEY AUTOINCREMENT,"
        "postId INTEGER NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,"
        "authorId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,"
        "parentCommentId INTEGER REFERENCES forum_comments(id) ON DELETE CASCADE,"
        "content TEXT NOT NULL,"
        "createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,"
        "updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP)",

        "CREATE TABLE IF NOT EXISTS forum_votes ("
        "postId INTEGER NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,"
        "userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,"
        "vote INTEGER NOT NULL CHECK (vote IN (-1, 1)),"
        "PRIMARY KEY (postId, userId))",

        "CREATE INDEX IF NOT EXISTS idx_forum_posts_category ON forum_posts(categoryId)",
        "CREATE INDEX IF NOT EXISTS idx_forum_posts_activity ON forum_posts(lastActivityAt)",
        "CREATE INDEX IF NOT EXISTS idx_forum_comments_post ON forum_comments(postId)",
    };
    for (const char *sql : statements) {
        if (!query.exec(QString::fromLatin1(sql)))
            qDebug() << "Forum schema error:" << query.lastError().text();
    }

    // Seed default categories once
    query.exec("SELECT COUNT(*) FROM forum_categories");
    if (query.next() && query.value(0).toInt() == 0) {
        struct Category { const char *name, *description, *color, *icon; };
        const Category defaults[] = {
            {"General", "Anything about studying, the platform or math in general", "#f97316", "\U0001F4AC"},
            {"Algebra", "Equations, functions, polynomials and more", "#3b82f6", "\U0001F4D0"},
            {"Calculus", "Limits, derivatives, integrals and series", "#a855f7", "\u222B"},
            {"Geometry", "Shapes, proofs, trigonometry", "#22c55e", "\U0001F4CF"},
            {"Statistics", "Probability, distributions and data", "#eab308", "\U0001F4CA"},
            {"Exam prep", "Tips, resources and study groups for upcoming exams", "#ef4444", "\U0001F4DD"},
        };
        int order = 0;
        for (const auto &c : defaults) {
            QSqlQuery insert(m_db);
            insert.prepare("INSERT INTO forum_categories (name, description, color, icon, sortOrder) VALUES (?, ?, ?, ?, ?)");
            insert.addBindValue(QString::fromUtf8(c.name));
            insert.addBindValue(QString::fromUtf8(c.description));
            insert.addBindValue(QString::fromUtf8(c.color));
            insert.addBindValue(QString::fromUtf8(c.icon));
            insert.addBindValue(order++);
            if (!insert.exec())
                qDebug() << "Failed to seed forum category:" << insert.lastError().text();
        }
    }
}

void database_manager::createProblemAttemptsTable()
{
    QSqlQuery query(m_db);

    bool success = query.exec("CREATE TABLE IF NOT EXISTS problem_attempts ("
                              "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                              "userId INTEGER NOT NULL,"
                              "problemId INTEGER NOT NULL,"
                              "answer TEXT NOT NULL,"
                              "correct BOOLEAN NOT NULL,"
                              "xpEarned INTEGER DEFAULT 0,"
                              "coinsEarned INTEGER DEFAULT 0,"
                              "timestamp DATETIME NOT NULL,"
                              "createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,"
                              "FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,"
                              "FOREIGN KEY (problemId) REFERENCES problems(id) ON DELETE CASCADE"
                              ")");

    if (!success) {
        qDebug() << "Error creating problem_attempts table:" << query.lastError().text();
        return;
    }

    query.exec("CREATE INDEX IF NOT EXISTS idx_attempts_userId ON problem_attempts(userId)");
    query.exec("CREATE INDEX IF NOT EXISTS idx_attempts_problemId ON problem_attempts(problemId)");
    query.exec("CREATE INDEX IF NOT EXISTS idx_attempts_timestamp ON problem_attempts(timestamp)");
    query.exec("CREATE INDEX IF NOT EXISTS idx_attempts_correct ON problem_attempts(correct)");

    qDebug() << "problem_attempts table created successfully";
}
