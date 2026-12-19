const userModel = require("../model/user.model")
const tokenBlackListModel = require("../model/blacklist.model")


const jwt = require("jsonwebtoken")


function getToken(req) {
    return req.cookies?.token || req.headers.authorization?.split(" ")[1]
}

function unauthorized(res) {
    return res.status(401).json({
        success: false,
        message: "Unauthorized"
    })
}

async function authMiddleware(req, res, next) {

    const token = getToken(req)

    if (!token) {
        return unauthorized(res)
    }

    try {
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY)

        const isTokenBlacklisted = await tokenBlackListModel.findOne({ token })

        if (isTokenBlacklisted) {
            return unauthorized(res)
        }

        const user = await userModel.findById(decodedToken.userId)

        if (!user) {
            return unauthorized(res)
        }

        req.user = user
        next()
    } catch (error) {
        // Invalid/expired token, blacklisted-token lookup failure, or a
        // malformed user id in the token: all are simply "unauthorized".
        return unauthorized(res)
    }
}

async function systemUserMiddleware(req, res, next) {

    const token = getToken(req)

    if (!token) {
        return unauthorized(res)
    }

    try {
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY)

        const isTokenBlacklisted = await tokenBlackListModel.findOne({ token })

        if (isTokenBlacklisted) {
            return unauthorized(res)
        }

        const user = await userModel.findById(decodedToken.userId).select("+systemUser")

        if (!user) {
            return unauthorized(res)
        }

        if (!user.systemUser) {
            return unauthorized(res)
        }

        req.user = user
        next()
    } catch (error) {
        return unauthorized(res)
    }
}



module.exports = { authMiddleware, systemUserMiddleware }
