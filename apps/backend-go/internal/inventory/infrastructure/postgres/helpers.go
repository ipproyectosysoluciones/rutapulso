package postgres

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/inventory/domain"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/shopspring/decimal"
)

// UUIDToPgUUID convierte uuid.UUID a pgtype.UUID
func UUIDToPgUUID(id uuid.UUID) pgtype.UUID {
	return pgtype.UUID{Bytes: id, Valid: true}
}

// PgUUIDToUUID convierte pgtype.UUID a uuid.UUID
func PgUUIDToUUID(pg pgtype.UUID) uuid.UUID {
	if !pg.Valid {
		return uuid.Nil
	}
	return pg.Bytes
}

// DecimalToNumeric convierte decimal.Decimal a pgtype.Numeric
func DecimalToNumeric(d decimal.Decimal) pgtype.Numeric {
	var n pgtype.Numeric
	_ = n.Scan(d.String())
	return n
}

// NumericToDecimal convierte pgtype.Numeric a decimal.Decimal
func NumericToDecimal(n pgtype.Numeric) decimal.Decimal {
	if !n.Valid {
		return decimal.Zero
	}
	b, _ := n.MarshalJSON()
	d, _ := decimal.NewFromString(string(b))
	return d
}

// NullNumeric convierte decimal.Decimal a pgtype.Numeric (nullable)
func NullNumeric(d decimal.Decimal) pgtype.Numeric {
	if d.IsZero() {
		return pgtype.Numeric{Valid: false}
	}
	return DecimalToNumeric(d)
}

// NullStringToPgText convierte *string a pgtype.Text
func NullStringToPgText(s *string) pgtype.Text {
	if s == nil {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: *s, Valid: true}
}

// PgTextToNullString convierte pgtype.Text a *string
func PgTextToNullString(pg pgtype.Text) *string {
	if !pg.Valid {
		return nil
	}
	return &pg.String
}

// NullInt64ToPgInt8 convierte *int64 a pgtype.Int8
func NullInt64ToPgInt8(i *int64) pgtype.Int8 {
	if i == nil {
		return pgtype.Int8{Valid: false}
	}
	return pgtype.Int8{Int64: *i, Valid: true}
}

// PgInt8ToNullInt64 convierte pgtype.Int8 a *int64
func PgInt8ToNullInt64(pg pgtype.Int8) *int64 {
	if !pg.Valid {
		return nil
	}
	return &pg.Int64
}

// NullTimeToPgTimestamptz convierte *time.Time a pgtype.Timestamptz
func NullTimeToPgTimestamptz(t *time.Time) pgtype.Timestamptz {
	if t == nil {
		return pgtype.Timestamptz{Valid: false}
	}
	return pgtype.Timestamptz{Time: *t, Valid: true}
}

// PgTimestamptzToNullTime convierte pgtype.Timestamptz a *time.Time
func PgTimestamptzToNullTime(pg pgtype.Timestamptz) *time.Time {
	if !pg.Valid {
		return nil
	}
	return &pg.Time
}

// JSONBToRawMessage convierte interface{} a json.RawMessage
func JSONBToRawMessage(v interface{}) ([]byte, error) {
	if v == nil {
		return []byte("null"), nil
	}
	return json.Marshal(v)
}

// RawMessageToJSONB convierte json.RawMessage a interface{}
func RawMessageToJSONB(data []byte, v interface{}) error {
	if len(data) == 0 || string(data) == "null" {
		return nil
	}
	return json.Unmarshal(data, v)
}

// StringToPgText convierte string a pgtype.Text
func StringToPgText(s string) pgtype.Text {
	return pgtype.Text{String: s, Valid: true}
}

// Int64ToPgInt8 convierte int64 a pgtype.Int8
func Int64ToPgInt8(i int64) pgtype.Int8 {
	return pgtype.Int8{Int64: i, Valid: true}
}

// Int32ToPgInt4 convierte int32 a pgtype.Int4
func Int32ToPgInt4(i int32) pgtype.Int4 {
	return pgtype.Int4{Int32: i, Valid: true}
}

// BoolToPgBool convierte bool a pgtype.Bool
func BoolToPgBool(b bool) pgtype.Bool {
	return pgtype.Bool{Bool: b, Valid: true}
}

// PgBoolToBool convierte pgtype.Bool a bool
func PgBoolToBool(pg pgtype.Bool) bool {
	if !pg.Valid {
		return false
	}
	return pg.Bool
}

// TimeToPgTimestamptz convierte time.Time a pgtype.Timestamptz
func TimeToPgTimestamptz(t time.Time) pgtype.Timestamptz {
	return pgtype.Timestamptz{Time: t, Valid: true}
}

// PgTimestamptzToTime convierte pgtype.Timestamptz a time.Time
func PgTimestamptzToTime(pg pgtype.Timestamptz) time.Time {
	if !pg.Valid {
		return time.Time{}
	}
	return pg.Time
}

// NullString convierte *string a pgtype.Text
func NullString(s *string) pgtype.Text {
	if s == nil {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: *s, Valid: true}
}

// NullInt32 convierte *int a pgtype.Int4
func NullInt32(i *int) pgtype.Int4 {
	if i == nil {
		return pgtype.Int4{Valid: false}
	}
	return pgtype.Int4{Int32: int32(*i), Valid: true}
}

// PgInt4ToNullInt convierte pgtype.Int4 a *int
func PgInt4ToNullInt(pg pgtype.Int4) *int {
	if !pg.Valid {
		return nil
	}
	val := int(pg.Int32)
	return &val
}

// MustNewQuantity crea una Quantity a partir de decimal.Decimal, panic si hay error
func MustNewQuantity(d decimal.Decimal) domain.Quantity {
	q, err := domain.NewQuantity(d)
	if err != nil {
		panic(err)
	}
	return q
}

// NullUUID convierte *uuid.UUID a pgtype.UUID
func NullUUID(u *uuid.UUID) pgtype.UUID {
	if u == nil {
		return pgtype.UUID{Valid: false}
	}
	return pgtype.UUID{Bytes: *u, Valid: true}
}

// PgUUIDToNullUUID convierte pgtype.UUID a *uuid.UUID
func PgUUIDToNullUUID(pg pgtype.UUID) *uuid.UUID {
	if !pg.Valid {
		return nil
	}
	var id uuid.UUID
	copy(id[:], pg.Bytes[:])
	return &id
}

// PgUUIDToNullWarehouseID convierte pgtype.UUID a *domain.WarehouseID
func PgUUIDToNullWarehouseID(pg pgtype.UUID) *domain.WarehouseID {
	if !pg.Valid {
		return nil
	}
	var id uuid.UUID
	copy(id[:], pg.Bytes[:])
	wid := domain.WarehouseID(id)
	return &wid
}

// WarehouseIDToUUIDPtr convierte *domain.WarehouseID a *uuid.UUID
func WarehouseIDToUUIDPtr(w *domain.WarehouseID) *uuid.UUID {
	if w == nil {
		return nil
	}
	id := uuid.UUID(*w)
	return &id
}

// MustNewUnitCost crea una UnitCost a partir de decimal.Decimal, panic si hay error
func MustNewUnitCost(d decimal.Decimal) domain.UnitCost {
	u, err := domain.NewUnitCost(d)
	if err != nil {
		panic(err)
	}
	return u
}

// stringFromNullString convierte string a string (identidad)
func stringFromNullString(s string) string {
	return s
}

// stringFromNullStringPtr convierte *string a string (vacío si nil)
func stringFromNullStringPtr(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
