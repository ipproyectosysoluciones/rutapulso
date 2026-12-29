package postgres

import (
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
)

// timePtrFromNull converts pgtype.Timestamptz to *time.Time
func timePtrFromNull(nt pgtype.Timestamptz) *time.Time {
	if !nt.Valid {
		return nil
	}
	return &nt.Time
}

// pgUUIDToUUID converts pgtype.UUID to uuid.UUID
func pgUUIDToUUID(u pgtype.UUID) uuid.UUID {
	if !u.Valid {
		return uuid.Nil
	}
	return uuid.UUID(u.Bytes)
}

// pgUUIDPtrToUUIDPtr converts pgtype.UUID to *uuid.UUID
func pgUUIDPtrToUUIDPtr(u pgtype.UUID) *uuid.UUID {
	if !u.Valid {
		return nil
	}
	id := uuid.UUID(u.Bytes)
	return &id
}

// pgTextToString converts pgtype.Text to string
func pgTextToString(t pgtype.Text) string {
	if !t.Valid {
		return ""
	}
	return t.String
}

// pgBoolToBool converts *bool to bool (for optional boolean filters)
func pgBoolToBool(b *bool) bool {
	if b == nil {
		return false
	}
	return *b
}
