const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const reservationsService = require('../services/reservations.service');
const reservationsSchema = require('../schemas/reservations.schema');

// Handles HTTP requests for the reservations module and delegates work to its service.
//
// TEMPORARY: validate.middleware.js is still an empty placeholder, so input is checked here
// with the Joi schemas. When the shared middleware is ready, remove validateInput() and let
// the route middleware do this step.
//
// ASSUMPTION: the auth middleware (not written yet) puts the verified token's user on
// request.user as { id, role }. Confirm the name with the auth team.

function validateInput(schema, input) {
  const { value, error } = schema.validate(input, { abortEarly: false });
  if (error) {
    throw new ApiError(400, error.details.map((detail) => detail.message).join('; '));
  }
  return value;
}

function getCurrentUser(request) {
  if (!request.user) {
    throw new ApiError(401, 'Authentication required');
  }
  return request.user;
}

// GET /reservations
const listReservations = asyncHandler(async (request, response) => {
  const currentUser = getCurrentUser(request);
  const query = validateInput(reservationsSchema.listReservationsQuery, request.query);

  const { data, meta } = await reservationsService.listReservations(currentUser, query);

  response.status(200).json({
    success: true,
    message: 'Reservations retrieved successfully',
    data,
    meta,
  });
});

// GET /reservations/{reservation_id}
const getReservation = asyncHandler(async (request, response) => {
  const currentUser = getCurrentUser(request);
  const { reservation_id: reservationId } = validateInput(
    reservationsSchema.reservationIdParams,
    request.params
  );

  const reservation = await reservationsService.getReservation(currentUser, reservationId);

  response.status(200).json({
    success: true,
    message: 'Reservation retrieved successfully',
    data: reservation,
  });
});

// POST /reservations
const createReservation = asyncHandler(async (request, response) => {
  const currentUser = getCurrentUser(request);
  const body = validateInput(reservationsSchema.createReservationBody, request.body);

  const reservation = await reservationsService.createReservation(currentUser, body);

  response.status(201).json({
    success: true,
    message: 'Reservation created successfully',
    data: reservation,
  });
});

// DELETE /reservations/{reservation_id}
const cancelReservation = asyncHandler(async (request, response) => {
  const currentUser = getCurrentUser(request);
  const { reservation_id: reservationId } = validateInput(
    reservationsSchema.reservationIdParams,
    request.params
  );

  await reservationsService.cancelReservation(currentUser, reservationId);

  response.status(204).send();
});

module.exports = {
  listReservations,
  getReservation,
  createReservation,
  cancelReservation,
};