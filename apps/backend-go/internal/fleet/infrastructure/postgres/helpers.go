package postgres

import (
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
)

// timePtrFromNull converts a pgtype.Timestamptz to *time.Time
func timePtrFromNull(nt pgtype.Timestamptz) *time.Time {
	if !nt.Valid {
		return nil
	}
	return &nt.Time
}

// pgUUIDPtrFromNull converts a pgtype.UUID to *uuid.UUID
func pgUUIDPtrFromNull(u pgtype.UUID) *uuid.UUID {
	if !u.Valid {
		return nil
	}
	id := uuid.UUID(u.Bytes)
	return &id
}

// nullStringToString converts a pgtype.Text to string
func nullStringToString(ns pgtype.Text) string {
	if !ns.Valid {
		return ""
	}
	return ns.String
}

// nullInt64ToInt64 converts a pgtype.Int8 to int64
func nullInt64ToInt64(ni pgtype.Int8) int64 {
	if !ni.Valid {
		return 0
	}
	return ni.Int64
}
