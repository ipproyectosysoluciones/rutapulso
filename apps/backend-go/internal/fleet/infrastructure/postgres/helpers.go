package postgres

import (
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

// timePtrFromNull converts a pgtype.Timestamptz to *time.Time
func timePtrFromNull(nt pgtype.Timestamptz) *time.Time {
	if !nt.Valid {
		return nil
	}
	return &nt.Time
}
