const pool = require('../config/database');

// Data access for the reservations module. All SQL for reservations lives in this file.
//
// TEMPORARY DATABASE ASSUMPTIONS (the database team has not published the final schema).
// If the real names differ, change them here only:
//   reservations(id, book_id, member_id, status, reserved_at, expires_at)
//   books(id, available_copies)
// status is one of: waiting, ready, fulfilled, cancelled.

// A reservation plus its place in the waiting line for that book.
// queue_position is only filled in for reservations that are still waiting.
const SELECT_RESERVATION = `
  SELECT
    r.id,
    r.book_id,
    r.member_id,
    r.status,
    r.reserved_at,
    r.expires_at,
    CASE WHEN r.status = 'waiting' THEN (
      SELECT COUNT(*)
      FROM reservations q
      WHERE q.book_id = r.book_id AND q.status = 'waiting' AND q.id <= r.id
    ) ELSE NULL END AS queue_position
  FROM reservations r
`;

// Lists reservations. memberId limits the result to one member (null = everyone).
async function findAll({ memberId, status, limit, offset }) {
  const conditions = [];
  const values = [];

  if (memberId) {
    conditions.push('r.member_id = ?');
    values.push(memberId);
  }
  if (status) {
    conditions.push('r.status = ?');
    values.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `${SELECT_RESERVATION} ${where} ORDER BY r.reserved_at DESC, r.id DESC LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM reservations r ${where}`,
    values
  );

  return { rows, total };
}

async function findById(id) {
  const [rows] = await pool.query(`${SELECT_RESERVATION} WHERE r.id = ?`, [id]);
  return rows[0] || null;
}

// Returns the member's reservation for this book that is still waiting or ready, if any.
async function findActiveByBookAndMember(bookId, memberId) {
  const [rows] = await pool.query(
    `SELECT id FROM reservations
     WHERE book_id = ? AND member_id = ? AND status IN ('waiting', 'ready')
     LIMIT 1`,
    [bookId, memberId]
  );
  return rows[0] || null;
}

// Used to check that a book exists and whether a copy can be borrowed right now.
async function findBookAvailability(bookId) {
  const [rows] = await pool.query(
    'SELECT id, available_copies FROM books WHERE id = ?',
    [bookId]
  );
  return rows[0] || null;
}

async function create({ bookId, memberId }) {
  const [result] = await pool.query(
    `INSERT INTO reservations (book_id, member_id, status, reserved_at)
     VALUES (?, ?, 'waiting', NOW())`,
    [bookId, memberId]
  );
  return result.insertId;
}

async function markCancelled(id) {
  const [result] = await pool.query(
    `UPDATE reservations SET status = 'cancelled'
     WHERE id = ? AND status IN ('waiting', 'ready')`,
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  findActiveByBookAndMember,
  findBookAvailability,
  create,
  markCancelled,
};