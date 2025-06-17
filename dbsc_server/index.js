const express = require("express");
const app = express();
const crypto = require("crypto");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const logger = require("log4js").getLogger();
logger.level = "all";

const COOKIE_MAX_AGE = 30000; // in milliseconds
const DOMAIN = "localhost";
const SCHEMA = "http";
const userDatabase = {};


class UserData {
    dbscToken;
    userToken;
    publicKey;
    challenge;
    userid;
    password;

    constructor(userid, password, dbscToken, challenge) {
        this.userid = userid;
        this.password = password;
        this.dbscToken = dbscToken;
        this.challenge = challenge;
        this.userToken = null;
        this.publicKey = null;
    }

    setChallenge(challenge) {
        this.challenge = challenge;
    }

    getChallenge() {
        return this.challenge;
    }

    setUserToken(userToken) {
        this.userToken = userToken;
    }

    getUserToken() {
        return this.userToken;
    }

    setPublicKey(publicKey) {
        this.publicKey = publicKey;
    }

    getPublicKey() {
        return this.publicKey;
    }

    setCookie(res) {
        res.cookie("userToken", this.getUserToken(), {
            maxAge: COOKIE_MAX_AGE,
            httpOnly: false,
            sameSite: "Lax",
            domain: DOMAIN,
            path: "/",
        });
    }
}

// Generate a random string using crypto
function generateRandomValue(length = 8) {
    return crypto.randomBytes(length).toString("base64url").replaceAll("-", "1").replaceAll("_", "2");
}

function verifySessionJWTAndRespond(req, res) {
    try {
        // Get DBSC token from query parameter
        const dbscToken = req.query["dbsc"];
        if (!dbscToken) {
            res.status(400).end();
            logger.error("[DBSC] === Sent Error Response: Missing dbcsToken parameter ===");
            return;
        }
        logger.debug("[DBSC] Received DBSC Token: ", dbscToken);

        // Retrieve the userdata for this session
        const userData = userDatabase[dbscToken];
        if (!userData) {
            res.status(400).end();
            logger.error("[DBSC] === Sent Error Response: Not found any userData for the dbcsToken ===");
        }

        // Retrieve the stored challenge for this session
        const storedChallenge = userData.getChallenge();
        if (!storedChallenge) {
            res.status(400).end();
            logger.error("[DBSC] === Sent Error Response: Not found any stored challenges for the dbcsToken ===");
            return;
        }
        logger.debug("[DBSC] Stored Challenge: ", storedChallenge);

        // Get the Sec-Session-Response JWT from the request headers
        const sessionResponseJWT = req.headers["sec-session-response"];
        if (!sessionResponseJWT) {
            res.status(400).end();
            logger.info("[DBSC] === Sent Error Response: Missing Sec-Session-Response header ===");
            return
        }
        logger.debug("[DBSC] Sec-Session-Response JWT:\n", sessionResponseJWT);

        // Decode the JWT without verification to extract the header and payload
        const decodedJWT = jwt.decode(sessionResponseJWT, { complete: true });
        if (!decodedJWT || !decodedJWT.payload || !decodedJWT.payload.key || !decodedJWT.payload.jti) {
            res.status(400).end();
            logger.info("[DBSC] === Sent Error Response: Failed to decode the JWT ===");
            return;
        }
        logger.debug("[DBSC] Decoded Sec-Session-Response JWT:\n", decodedJWT);

        let publicKey;
        if (userData.getPublicKey() === null) {
            // Get the public key from the JWT payload (registration)
            const key = {
                key: decodedJWT.payload.key,
                format: "jwk"
            };

            publicKey = crypto.createPublicKey(key);
            userData.setPublicKey(key);
        } else {
            // Use the public key stored in the user database (refresh)
            publicKey = crypto.createPublicKey(userData.getPublicKey());
        }

        // Verify the JWT using the public key and the expected audience
        const verifiedJWT = jwt.verify(sessionResponseJWT, publicKey, {
            algorithms: ["RS256"],
        });

        // Verify the challenge (jti) in the JWT against the stored challenge
        if (verifiedJWT.jti !== storedChallenge) {
            res.status(400).end();
            logger.info(`[DBSC] === Sent Error Response: Challenge mismatch: ${verifiedJWT.jti}, ${storedChallenge} ===`);
            return;
        }

        // 検証にした成功ログを出力
        logger.info("[DBSC] JWT Verification was Successful");

        // Generate user token and set it as a cookie
        const userToken = generateRandomValue();
        logger.debug("Generated User Token: ", userToken);

        // Update the user database with the new user token.
        userData.setUserToken(userToken);

        // Generate the response payload for DBSC
        userData.setCookie(res);
        const responsePayload = {
            "session_identifier": dbscToken,
            "refresh_url": "/refresh?dbsc=" + dbscToken,
            "defer_requests": true,
            "scope": {
                "origin": `${SCHEMA}://${DOMAIN}`,
                "scope_specification": [
                    {
                        "type": "include",
                        "domain": DOMAIN,
                        "path": "/"
                    }
                ]
            },
            "credentials": [{
                "type": "cookie",
                "name": "userToken",
                "attributes": `Domain=${DOMAIN}; Path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE};`,
            }]
        };

        logger.debug("[DBSC] Response Payload:\n", responsePayload);
        res.json(responsePayload).end();
        logger.info("[DBSC] === Sent response ===");
    } catch (e) {
        res.status(400).end();
        logger.error(`=== Sent Error Response: ${e} ===`);
    }
}

// Debugging middleware to log incoming requests
app.use((req, res, next) => {
    if (!req.path.startsWith("/.well-known")) {
        logger.info(`[Received Request] ${req.method} ${req.path}`,);
    }
    res.setHeader("Cache-Control", "no-store");
    next();
});

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("pub"));
app.use(cookieParser());

app.get("/database", (req, res) => {
    res.json(userDatabase).end();
});

// GET /login endpoint - generates a session token and challenge
app.post("/login", (req, res) => {
    logger.info("=== Received Login Request ===");

    const id = req.body.id;
    const password = req.body.password;

    // Generate a unique session token and challenge key, and set a header with session registration details
    const dbscToken = generateRandomValue();
    const challenge = generateRandomValue();
    const sessionRegistration = `(RS256);challenge="${challenge}";path="/registration?dbsc=${dbscToken}";authorization="test"`;
    res.setHeader("Sec-Session-Registration", sessionRegistration);
    logger.debug("Sec-Session-Registration header set:", sessionRegistration);

    // Save the challenge in the in-memory userDatabase using the session token as key
    let userData = new UserData(id, password, dbscToken, challenge);
    userDatabase[dbscToken] = userData;

    res.redirect("/");
    logger.info("=== Sent response with Sec-Session-Registration header. ===");
});

// GET /login endpoint - generates a session token and challenge
app.post("/login_without_dbsc", (req, res) => {
    logger.info("=== Received Login Request ===");

    const id = req.body.id;
    const password = req.body.password;
    const dummy = generateRandomValue();
    const userToken = generateRandomValue();

    // Save the challenge in the in-memory userDatabase using the session token as key
    let userData = new UserData(id, password, null, null);
    userData.setUserToken(userToken);
    userDatabase[dummy] = userData;

    userData.setCookie(res);
    res.redirect("/");
    logger.info("=== Sent response without Sec-Session-Registration header. ===");
});


// POST /registration endpoint - verifies the JWT and registers the session
app.post("/registration", async (req, res) => {
    logger.info("[DBSC] === Received DBSC Registration Request. ===");
    verifySessionJWTAndRespond(req, res);
});

// POST /refresh endpoint - refreshes the session and generates a new challenge
app.post("/refresh", (req, res) => {
    logger.info("[DBSC] === Received Refresh Request ===");

    if (!req.headers["sec-session-response"]) {
        const dbscToken = req.query["dbsc"];
        if (!dbscToken) {
            res.status(400).end();
            logger.error("[DBSC] === Sent Error Response: Missing dbcsToken parameter ===");
            return;
        }
        logger.debug("[DBSC] DBSC Token:\n", dbscToken);

        const userData = userDatabase[dbscToken];
        if (!userData) {
            res.status(400).end();
            logger.error("[DBSC] === Sent Error Response: Not found any userData for the dbcsToken ===");
            return;
        }

        // Generate a new challenge and set it in the response header
        const newChallenge = generateRandomValue();
        userData.setChallenge(newChallenge);
        logger.debug("[DBSC] New Challenge:\n", newChallenge);
        res.setHeader("Sec-Session-Challenge", `"${newChallenge}";id="${dbscToken}"`);

        res.status(401).end();
        logger.info("[DBSC] === Sent New Challenge Response ===");
        return;
    } else {
        verifySessionJWTAndRespond(req, res);
    }
});

app.get("/user", (req, res) => {
    const userToken = req.cookies.userToken;
    const userData = Object.values(userDatabase).find(user => user.getUserToken() === userToken);
    if (!userToken || !userData) {
        logger.error("[DBSC] === Sent Error Response: Missing userToken cookie ===");
        res.end(`
            <!DOCTYPE html>
                <html lang="ja">
                <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>DBSC test website - User Page</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
                <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@500&display=swap" rel="stylesheet">
                <style>
                    body {
                    background: linear-gradient(135deg, #74ebd5 0%, #ACB6E5 100%);
                    font-family: 'Roboto', sans-serif;
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    }
                    .login-card {
                    background: #fff;
                    border-radius: 1.5rem;
                    box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.2);
                    padding: 2.5rem 2rem;
                    width: 100%;
                    max-width: 400px;
                    }
                    .login-title {
                    font-weight: 700;
                    letter-spacing: 1px;
                    margin-bottom: 2rem;
                    color:rgb(200, 78, 78);
                    text-align: center;
                    }
                    .form-control:focus {
                    border-color: #4e54c8;
                    box-shadow: 0 0 0 0.2rem rgba(78, 84, 200, 0.15);
                    }
                    .btn-login {
                    background: linear-gradient(90deg, #4e54c8 0%, #8f94fb 100%);
                    border: none;
                    color: #fff;
                    font-weight: 600;
                    letter-spacing: 1px;
                    transition: background 0.3s;
                    }
                    .btn-login:hover {
                    background: linear-gradient(90deg, #8f94fb 0%, #4e54c8 100%);
                    }
                </style>
                </head>
                <body>
                <div class="login-card shadow">
                    <div class="login-title">Authentication Required!
                    <div class="sx-12" style="margin-top: 1rem;">
                        <a href="/index.html" class="btn btn-primary w-100">Return to Top</a>
                    </div>
                </div>
                <script>
                    setInterval(() => {
                        if(!document.cookie){
                            console.log(\`%c [\${new Date().toTimeString()}] SessionCookie: N/A\`, "color: #000000; background-color: #fde9cd;")
                        }else{
                            console.log(\`%c [\${new Date().toTimeString()}] SessionCookie: \${document.cookie}\`, "color: #000000; background-color: #cfe6c3;")
                        }
                    }, 1000);
                </script>

                <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
                </body>
                </html>
        `);
        return;
    }

    res.end(`
        <!DOCTYPE html>
            <html lang="ja">
            <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>DBSC test website - User Page</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
            <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@500&display=swap" rel="stylesheet">
            <style>
                body {
                background: linear-gradient(135deg, #74ebd5 0%, #ACB6E5 100%);
                font-family: 'Roboto', sans-serif;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                }
                .login-card {
                background: #fff;
                border-radius: 1.5rem;
                box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.2);
                padding: 2.5rem 2rem;
                width: 100%;
                max-width: 400px;
                }
                .login-title {
                font-weight: 700;
                letter-spacing: 1px;
                margin-bottom: 2rem;
                color: #4e54c8;
                text-align: center;
                }
                .form-control:focus {
                border-color: #4e54c8;
                box-shadow: 0 0 0 0.2rem rgba(78, 84, 200, 0.15);
                }
                .btn-login {
                background: linear-gradient(90deg, #4e54c8 0%, #8f94fb 100%);
                border: none;
                color: #fff;
                font-weight: 600;
                letter-spacing: 1px;
                transition: background 0.3s;
                }
                .btn-login:hover {
                background: linear-gradient(90deg, #8f94fb 0%, #4e54c8 100%);
                }
            </style>
            </head>
            <body>
            <div class="login-card shadow">
                <div class="login-title">Hello ${userData.userid}!</div>
                <div class="sx-12" style="margin-top: 1rem;">
                    <a href="/index.html" class="btn btn-primary w-100">Return to Top</a>
                </div>
            </div>
            <script>
                    setInterval(() => {
                        if(!document.cookie){
                            console.log(\`%c [\${new Date().toTimeString()}] SessionCookie: N/A\`, "color: #000000; background-color: #fde9cd;")
                        }else{
                            console.log(\`%c [\${new Date().toTimeString()}] SessionCookie: \${document.cookie}\`, "color: #000000; background-color: #cfe6c3;")
                        }
                    }, 1000);            </script>
            <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
            </body>
            </html>
    `);
});


// Start the server and listen on port 80
app.listen(80, () => {
    console.log("Server is running on port 80");
});