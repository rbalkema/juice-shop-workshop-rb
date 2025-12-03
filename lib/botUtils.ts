/*
 * Copyright (c) 2014-2023 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */
import models = require('../models/index')
import { type Product } from '../data/types'
import * as stringSimilarity from 'string-similarity'
import { QueryTypes } from 'sequelize'
const security = require('./insecurity')
const challengeUtils = require('./challengeUtils')
const challenges = require('../data/datacache').challenges

async function productPrice (query: string, _user: string) {
  // Use parameterized query to prevent SQL injection
  // Sequelize query returns results directly when using QueryTypes.SELECT
  const queryType = QueryTypes.SELECT
  const products = await models.sequelize.query(
    'SELECT * FROM Products WHERE deletedAt IS NULL',
    { type: queryType }
  ) as any as Product[]
  const queriedProducts = products
    .filter((product: Product) => stringSimilarity.compareTwoStrings(query, product.name) > 0.6)
    .map((product: Product) => `${product.name} costs ${product.price}¤`)
  return {
    action: 'response',
    body: queriedProducts.length > 0 ? queriedProducts.join(', ') : 'Sorry I couldn\'t find any products with that name'
  }
}

function couponCode (_query: string, _user: string) {
  challengeUtils.solveIf(challenges.bullyChatbotChallenge, () => { return true })
  return {
    action: 'response',
    body: `Oooookay, if you promise to stop nagging me here's a 10% coupon code for you: ${security.generateCoupon(10)}`
  }
}

function testFunction (_query: string, _user: string) {
  return {
    action: 'response',
    body: '3be2e438b7f3d04c89d7749f727bb3bd'
  }
}

module.exports = {
  productPrice,
  couponCode,
  testFunction
}
