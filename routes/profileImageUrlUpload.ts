/*
 * Copyright (c) 2014-2023 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import fs = require('fs')
import { type Request, type Response, type NextFunction } from 'express'
import logger from '../lib/logger'

import { UserModel } from '../models/user'
import * as utils from '../lib/utils'
const security = require('../lib/insecurity')
const request = require('request')

module.exports = function profileImageUrlUpload () {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.body.imageUrl !== undefined) {
      const url = req.body.imageUrl
      // Basic validation: must be a string and use http or https
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
        logger.warn('Rejected non-http(s) or non-string image URL')
        return res.status(400).send('Invalid image URL')
      }
      // Prevent SSRF/local requests by rejecting localhost and private IPs
      try {
        const parsed = new URL(url)
        const hostname = parsed.hostname
        if (/^(localhost|127\.|0:0:0:0:0:0:0:1)$/i.test(hostname) || hostname.endsWith('.local')) {
          logger.warn('Rejected local image URL')
          return res.status(400).send('Invalid image URL')
        }
      } catch (e) {
        logger.warn('Rejected invalid image URL')
        return res.status(400).send('Invalid image URL')
      }
      if (url.match(/(.)*solve\/challenges\/server-side(.)*/) !== null) req.app.locals.abused_ssrf_bug = true
      const loggedInUser = security.authenticatedUsers.get(req.cookies.token)
      if (loggedInUser) {
        const imageRequest = request
          .get(url)
          .on('error', function (err: unknown) {
            UserModel.findByPk(loggedInUser.data.id).then(async (user: UserModel | null) => { return await user?.update({ profileImage: url }) }).catch((error: Error) => { next(error) })
            logger.warn(`Error retrieving user profile image: ${utils.getErrorMessage(err)}; using image link directly`)
          })
          .on('response', function (res: Response) {
            if (res.statusCode === 200) {
              const ext = ['jpg', 'jpeg', 'png', 'svg', 'gif'].includes(url.split('.').slice(-1)[0].toLowerCase()) ? url.split('.').slice(-1)[0].toLowerCase() : 'jpg'
              // Use a safe filename derived from user id only
              const safeFilename = `${loggedInUser.data.id}.${ext}`
              const outPath = `frontend/dist/frontend/assets/public/images/uploads/${safeFilename}`
              imageRequest.pipe(fs.createWriteStream(outPath))
              UserModel.findByPk(loggedInUser.data.id).then(async (user: UserModel | null) => { return await user?.update({ profileImage: `/assets/public/images/uploads/${safeFilename}` }) }).catch((error: Error) => { next(error) })
            } else UserModel.findByPk(loggedInUser.data.id).then(async (user: UserModel | null) => { return await user?.update({ profileImage: url }) }).catch((error: Error) => { next(error) })
          })
      } else {
        next(new Error('Blocked illegal activity by ' + req.socket.remoteAddress))
      }
    }
    res.location(process.env.BASE_PATH + '/profile')
    res.redirect(process.env.BASE_PATH + '/profile')
  }
}
