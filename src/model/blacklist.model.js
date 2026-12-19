const mongoose = require("mongoose")

const tokenBlackListSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required"],
        unique: true,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        // JWTs expire after 3 days, so blacklisted tokens only need to be
        // kept for the same period. MongoDB removes them automatically.
        index: { expireAfterSeconds: 259200 }
    }
})

const tokenBlackListModel = mongoose.model("blacklist", tokenBlackListSchema)

module.exports = tokenBlackListModel
