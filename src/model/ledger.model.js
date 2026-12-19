const mongoose = require("mongoose")

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Ledger entry must be associated with an account"],
        index: true,
        immutable: true
    },
    amount: {
        type: Number,
        required: [true, "Ledger amount is required"],
        validate: {
            validator: function (value) {
                return value > 0
            },
            message: "Ledger amount must be greater than 0"
        },
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: [true, "Ledger entry must be associated with a transaction"],
        index: true,
        immutable: true
    },
    type: {
        type: String,
        enum: ["CREDIT", "DEBIT"],
        required: [true, "Ledger entry type is required"],
        immutable: true
    }
}, {
    timestamps: true
})

ledgerSchema.index({ account: 1, createdAt: -1 })

// Ledger entries are an audit trail: once created, they can never be
// changed or removed. Corrections must be made with new entries.
function preventLedgerMutation() {
    throw new Error("Ledger entries are immutable and cannot be modified or deleted")
}

ledgerSchema.pre("save", function () {
    if (!this.isNew) {
        preventLedgerMutation()
    }
})

ledgerSchema.pre("updateOne", preventLedgerMutation)
ledgerSchema.pre("updateMany", preventLedgerMutation)
ledgerSchema.pre("findOneAndUpdate", preventLedgerMutation)
ledgerSchema.pre("replaceOne", preventLedgerMutation)
ledgerSchema.pre("findOneAndReplace", preventLedgerMutation)
ledgerSchema.pre("deleteOne", preventLedgerMutation)
ledgerSchema.pre("deleteMany", preventLedgerMutation)
ledgerSchema.pre("findOneAndDelete", preventLedgerMutation)
ledgerSchema.pre("bulkWrite", preventLedgerMutation)

const ledgerModel = mongoose.model("ledger", ledgerSchema)

module.exports = ledgerModel
