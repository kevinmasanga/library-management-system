const express = require('express');
const reservationsController = require('../controllers/reservations.controller');

// Defines reservations API routes and connects them to controllers.
//
// This router is mounted by the group leader in app.js as: app.use('/v1/reservations', router)
// so the paths below are relative to /v1/reservations.
//
// TODO (shared middleware not written yet): once auth.middleware.js exports its login check,
// add it before every route, for example:
//   router.use(authenticate);
// Until then the controller refuses any request that has no request.user (401).

const router = express.Router();

router.get('/', reservationsController.listReservations);
router.post('/', reservationsController.createReservation);
router.get('/:reservation_id', reservationsController.getReservation);
router.delete('/:reservation_id', reservationsController.cancelReservation);

module.exports = router;