const transactionModel = require("../model/transaction.model")
const accountModel = require("../model/account.model")
const ledgerModel = require("../model/ledger.model")
const mongoose = require("mongoose")
const emailService = require("../services/email.service")

function isValidAmount(amount) {
    return typeof amount === "number" && Number.isFinite(amount) && amount > 0
}

// Returns a response if this idempotency key was already used, otherwise null.
function existingTransactionResponse(res, existingTransaction) {
    if (!existingTransaction) {
        return null
    }
    if (existingTransaction.status === "COMPLETED") {
        return res.status(400).json({
            message: "Transaction already exists",
            transaction: existingTransaction
        })
    }
    if (existingTransaction.status === "PENDING") {
        return res.status(200).json({
            message: "Transaction is already in progress",
        })
    }
    if (existingTransaction.status === "FAILED") {
        return res.status(400).json({
            message: "Transaction is failed",
        })
    }
    return null
}

async function createTransaction(req, res) {

    const { fromAccount, toAccount, amount, idempotencyKey } = req.body || {}

    if (!fromAccount || !toAccount || !isValidAmount(amount) || !idempotencyKey) {
        return res.status(400).json({
            success: false,
            message: "Invalid Format"
        })
    }

    if (String(fromAccount) === String(toAccount)) {
        return res.status(400).json({
            success: false,
            message: "Cannot transfer to the same account"
        })
    }

    if (!mongoose.Types.ObjectId.isValid(fromAccount) || !mongoose.Types.ObjectId.isValid(toAccount)) {
        return res.status(400).json({
            success: false,
            message: "Invalid Account"
        })
    }

    // The source account must belong to the logged-in user. Looking it up
    // by owner as well means another user's account looks exactly like a
    // non-existent one, so nothing about it is leaked.
    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
        user: req.user._id,
    })

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({
            success: false,
            message: "Invalid Account"
        })
    }

    const isTransactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })

    const existingResponse = existingTransactionResponse(res, isTransactionAlreadyExists)
    if (existingResponse) {
        return existingResponse
    }

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            success: false,
            message: "Account is not active",
        })
    }

    const balance = await fromUserAccount.getBalance()

    if (balance < amount) {
        return res.status(400).json({
            success: false,
            message: `Insufficient Balance. Current balance is ${balance}`,
        })
    }

    let transaction;
    let session;

    try {

        session = await mongoose.startSession()

        session.startTransaction()

        transaction = (await transactionModel.create([{
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        }], {
            session
        }))[0]

        await ledgerModel.create([{
            account: fromAccount,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], {
            session
        })

        await ledgerModel.create([{
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], {
            session
        })

        await transactionModel.findOneAndUpdate({
            _id: transaction._id
        }, {
            status: "COMPLETED"
        }, {
            session
        })

        transaction.status = "COMPLETED"

        await session.commitTransaction()
    } catch (error) {
        if (session && session.inTransaction()) {
            await session.abortTransaction()
        }
        return res.status(500).json({
            success: false,
            message: "Transaction failed",
            error: error.message
        })
    } finally {
        if (session) {
            await session.endSession()
        }
    }


    emailService.sendTransactionEmail(req.user.email, req.user.name, amount, "DEBIT")

    res.status(200).json({
        success: true,
        message: "Transaction completed successfully",
        transaction
    })

}

async function initialFunds(req, res) {


    const { toAccount, amount, idempotencyKey } = req.body || {}

    if (!toAccount || !isValidAmount(amount) || !idempotencyKey) {
        return res.status(400).json({
            success: false,
            message: "Invalid Format"
        })
    }

    if (!mongoose.Types.ObjectId.isValid(toAccount)) {
        return res.status(400).json({
            success: false,
            message: "Invalid Account"
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if (!toUserAccount) {
        return res.status(400).json({
            success: false,
            message: "Invalid Account"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id,
    })

    if (!fromUserAccount) {
        return res.status(400).json({
            success: false,
            message: "Invalid Account"
        })
    }

    const isTransactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    })

    const existingResponse = existingTransactionResponse(res, isTransactionAlreadyExists)
    if (existingResponse) {
        return existingResponse
    }

    let transaction;
    let session;

    try {
        session = await mongoose.startSession()
        session.startTransaction()

        transaction = new transactionModel({
            fromAccount: fromUserAccount._id,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        })

        await ledgerModel.create([{
            account: fromUserAccount._id,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], {
            session
        })

        await ledgerModel.create([{
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], {
            session
        })

        transaction.status = "COMPLETED"
        await transaction.save({ session })

        await session.commitTransaction()
    } catch (error) {
        if (session && session.inTransaction()) {
            await session.abortTransaction()
        }
        return res.status(500).json({
            success: false,
            message: "Transaction failed",
            error: error.message
        })
    } finally {
        if (session) {
            await session.endSession()
        }
    }

    return res.status(200).json({
        success: true,
        message: "Initial funds added successfully",
        transaction
    })
}



module.exports = { createTransaction, initialFunds }
