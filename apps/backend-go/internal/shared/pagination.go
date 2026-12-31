package shared

import (
	"encoding/base64"
	"fmt"
	"strconv"
	"strings"
)

// =============================================================================
// PAGINATION
// =============================================================================

// Cursor represents an opaque pagination cursor
type Cursor string

// DecodeCursor decodes a cursor string to its components
func DecodeCursor(cursor Cursor) (offset int, err error) {
	if cursor == "" {
		return 0, nil
	}

	data, err := base64.URLEncoding.DecodeString(string(cursor))
	if err != nil {
		return 0, NewValidationError("pagination.DecodeCursor", "invalid cursor format", err)
	}

	parts := strings.Split(string(data), ":")
	if len(parts) != 2 {
		return 0, NewValidationError("pagination.DecodeCursor", "invalid cursor structure", nil)
	}

	offset, err = strconv.Atoi(parts[1])
	if err != nil {
		return 0, NewValidationError("pagination.DecodeCursor", "invalid offset in cursor", err)
	}

	return offset, nil
}

// EncodeCursor encodes offset to cursor string
func EncodeCursor(offset int) Cursor {
	return Cursor(base64.URLEncoding.EncodeToString([]byte(fmt.Sprintf("v1:%d", offset))))
}

// PageRequest represents a pagination request
type PageRequest struct {
	Limit  int    `json:"limit,omitempty" query:"limit"`
	Cursor Cursor `json:"cursor,omitempty" query:"cursor"`
	Sort   string `json:"sort,omitempty" query:"sort"`
	Filter string `json:"filter,omitempty" query:"filter"`
}

// Validate validates the page request
func (p *PageRequest) Validate(maxLimit int) error {
	if p.Limit <= 0 {
		p.Limit = 20 // default
	}
	if p.Limit > maxLimit {
		return NewValidationError("pagination.Validate", "limit exceeds maximum", nil).
			WithDetail("limit", p.Limit).
			WithDetail("max_limit", maxLimit)
	}
	if p.Sort != "" {
		// Validate sort field (allowlist approach would be better per domain)
		validSorts := []string{"created_at", "updated_at", "name", "id"}
		valid := false
		for _, v := range validSorts {
			if p.Sort == v || p.Sort == "-"+v {
				valid = true
				break
			}
		}
		if !valid {
			return NewValidationError("pagination.Validate", "invalid sort field", nil).
				WithDetail("sort", p.Sort)
		}
	}
	return nil
}

// PageResponse represents a paginated response
type PageResponse[T any] struct {
	Data       []T     `json:"data"`
	NextCursor *Cursor `json:"next_cursor,omitempty"`
	HasMore    bool    `json:"has_more"`
	TotalCount *int64  `json:"total_count,omitempty"`
}

// NewPageResponse creates a new page response
func NewPageResponse[T any](data []T, limit int, totalCount *int64) *PageResponse[T] {
	hasMore := false
	var nextCursor *Cursor

	if len(data) == limit {
		hasMore = true
		// In a real implementation, this would be the cursor of the last item
		// For offset-based, we'd need the actual offset
	}

	return &PageResponse[T]{
		Data:       data,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: totalCount,
	}
}

// OffsetLimitRequest represents offset-based pagination (legacy)
type OffsetLimitRequest struct {
	Offset int `json:"offset,omitempty" query:"offset"`
	Limit  int `json:"limit,omitempty" query:"limit"`
}

// Validate validates the offset/limit request
func (o *OffsetLimitRequest) Validate(maxLimit int) error {
	if o.Limit <= 0 {
		o.Limit = 20
	}
	if o.Limit > maxLimit {
		return NewValidationError("pagination.Validate", "limit exceeds maximum", nil).
			WithDetail("limit", o.Limit).
			WithDetail("max_limit", maxLimit)
	}
	if o.Offset < 0 {
		return NewValidationError("pagination.Validate", "offset cannot be negative", nil).
			WithDetail("offset", o.Offset)
	}
	return nil
}

// =============================================================================
// SORT DIRECTION
// =============================================================================

type SortDirection string

const (
	SortAsc  SortDirection = "asc"
	SortDesc SortDirection = "desc"
)

// SortField represents a sort field with direction
type SortField struct {
	Field     string
	Direction SortDirection
}

// ParseSort parses a sort string (e.g., "-created_at" or "name")
func ParseSort(sort string) (SortField, error) {
	if sort == "" {
		return SortField{Field: "created_at", Direction: SortDesc}, nil
	}

	direction := SortAsc
	field := sort
	if strings.HasPrefix(sort, "-") {
		direction = SortDesc
		field = sort[1:]
	}

	// Validate field (would be domain-specific)
	return SortField{Field: field, Direction: direction}, nil
}

func (sf SortField) String() string {
	if sf.Direction == SortDesc {
		return "-" + sf.Field
	}
	return sf.Field
}

// SQLOrderBy returns the SQL ORDER BY clause
func (sf SortField) SQLOrderBy() string {
	dir := "ASC"
	if sf.Direction == SortDesc {
		dir = "DESC"
	}
	return fmt.Sprintf("%s %s", sf.Field, dir)
}

// =============================================================================
// FILTER
// =============================================================================

// Filter represents a filter condition
type Filter struct {
	Field    string
	Operator string
	Value    any
}

// FilterBuilder helps build filter queries
type FilterBuilder struct {
	filters []Filter
}

func NewFilterBuilder() *FilterBuilder {
	return &FilterBuilder{filters: make([]Filter, 0)}
}

func (fb *FilterBuilder) Add(field, operator string, value any) *FilterBuilder {
	fb.filters = append(fb.filters, Filter{Field: field, Operator: operator, Value: value})
	return fb
}

func (fb *FilterBuilder) AddEq(field string, value any) *FilterBuilder {
	return fb.Add(field, "=", value)
}

func (fb *FilterBuilder) AddNeq(field string, value any) *FilterBuilder {
	return fb.Add(field, "!=", value)
}

func (fb *FilterBuilder) AddLike(field string, value any) *FilterBuilder {
	return fb.Add(field, "ILIKE", "%"+fmt.Sprint(value)+"%")
}

func (fb *FilterBuilder) AddIn(field string, values []any) *FilterBuilder {
	return fb.Add(field, "IN", values)
}

func (fb *FilterBuilder) Build() []Filter {
	return fb.filters
}

// ToSQL builds WHERE clause and args
func (fb *FilterBuilder) ToSQL() (string, []any) {
	if len(fb.filters) == 0 {
		return "", nil
	}

	var clauses []string
	var args []any

	for i, f := range fb.filters {
		placeholder := fmt.Sprintf("$%d", i+1)
		clauses = append(clauses, fmt.Sprintf("%s %s %s", f.Field, f.Operator, placeholder))
		args = append(args, f.Value)
	}

	return "WHERE " + strings.Join(clauses, " AND "), args
}
