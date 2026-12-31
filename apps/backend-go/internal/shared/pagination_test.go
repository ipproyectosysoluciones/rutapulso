package shared

import (
	"errors"
	"testing"
)

func TestEncodeDecodeCursor(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name   string
		offset int
	}{
		{"zero", 0},
		{"small", 10},
		{"medium", 100},
		{"large", 10000},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			cursor := EncodeCursor(tt.offset)
			decoded, err := DecodeCursor(cursor)
			if err != nil {
				t.Fatalf("DecodeCursor failed: %v", err)
			}
			if decoded != tt.offset {
				t.Errorf("Decoded offset = %d, want %d", decoded, tt.offset)
			}
		})
	}
}

func TestDecodeCursor_Empty(t *testing.T) {
	t.Parallel()

	offset, err := DecodeCursor("")
	if err != nil {
		t.Errorf("Empty cursor should not error: %v", err)
	}
	if offset != 0 {
		t.Errorf("Empty cursor should decode to offset 0, got %d", offset)
	}
}

func TestDecodeCursor_Invalid(t *testing.T) {
	t.Parallel()

	_, err := DecodeCursor("invalid")
	if err == nil {
		t.Error("Invalid cursor should return error")
	}
	if !IsValidation(err) {
		t.Errorf("Invalid cursor should be validation error, got %v", err)
	}
}

func TestDecodeCursor_WrongStructure(t *testing.T) {
	t.Parallel()

	// Valid base64 but wrong structure
	cursor := Cursor("dGVzdA==") // "test" in base64
	_, err := DecodeCursor(cursor)
	if err == nil {
		t.Error("Wrong structure cursor should return error")
	}
}

func TestPageRequest_Validate(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		req       PageRequest
		maxLimit  int
		wantError bool
		errorCode ErrorCode
	}{
		{
			name:      "default values",
			req:       PageRequest{},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "valid limit",
			req:       PageRequest{Limit: 50},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "limit exceeds max",
			req:       PageRequest{Limit: 150},
			maxLimit:  100,
			wantError: true,
			errorCode: ErrCodeValidation,
		},
		{
			name:      "zero limit (defaults to 20)",
			req:       PageRequest{Limit: 0},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "negative limit (defaults to 20)",
			req:       PageRequest{Limit: -10},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "valid sort",
			req:       PageRequest{Sort: "created_at"},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "valid sort descending",
			req:       PageRequest{Sort: "-created_at"},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "invalid sort field",
			req:       PageRequest{Sort: "invalid_field"},
			maxLimit:  100,
			wantError: true,
			errorCode: ErrCodeValidation,
		},
		{
			name:      "valid cursor",
			req:       PageRequest{Cursor: EncodeCursor(50)},
			maxLimit:  100,
			wantError: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			req := tt.req // copy
			err := req.Validate(tt.maxLimit)
			if tt.wantError {
				if err == nil {
					t.Error("Expected error but got nil")
				} else if !IsCode(err, tt.errorCode) {
					t.Errorf("Error code = %v, want %v", getErrorCode(err), tt.errorCode)
				}
			} else {
				if err != nil {
					t.Errorf("Unexpected error: %v", err)
				}
			}
		})
	}
}

func getErrorCode(err error) ErrorCode {
	var appErr *AppError
	if errors.As(err, &appErr) {
		return appErr.Code
	}
	return ""
}

func TestNewPageResponse(t *testing.T) {
	t.Parallel()

	data := []string{"a", "b", "c"}
	resp := NewPageResponse(data, 20, nil)

	if len(resp.Data) != 3 {
		t.Errorf("Data length = %d, want 3", len(resp.Data))
	}
	if resp.HasMore {
		t.Error("HasMore should be false when data < limit")
	}
	if resp.NextCursor != nil {
		t.Error("NextCursor should be nil when no more data")
	}
}

func TestOffsetLimitRequest_Validate(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		req       OffsetLimitRequest
		maxLimit  int
		wantError bool
	}{
		{
			name:      "default values",
			req:       OffsetLimitRequest{},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "valid offset and limit",
			req:       OffsetLimitRequest{Offset: 10, Limit: 20},
			maxLimit:  100,
			wantError: false,
		},
		{
			name:      "limit exceeds max",
			req:       OffsetLimitRequest{Limit: 150},
			maxLimit:  100,
			wantError: true,
		},
		{
			name:      "negative offset",
			req:       OffsetLimitRequest{Offset: -1},
			maxLimit:  100,
			wantError: true,
		},
		{
			name:      "zero limit (defaults to 20)",
			req:       OffsetLimitRequest{Limit: 0},
			maxLimit:  100,
			wantError: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			req := tt.req
			err := req.Validate(tt.maxLimit)
			if tt.wantError {
				if err == nil {
					t.Error("Expected error but got nil")
				}
			} else {
				if err != nil {
					t.Errorf("Unexpected error: %v", err)
				}
			}
		})
	}
}

func TestParseSort(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		input     string
		wantField string
		wantDir   SortDirection
		wantError bool
	}{
		{
			name:      "empty (default)",
			input:     "",
			wantField: "created_at",
			wantDir:   SortDesc,
			wantError: false,
		},
		{
			name:      "ascending",
			input:     "name",
			wantField: "name",
			wantDir:   SortAsc,
			wantError: false,
		},
		{
			name:      "descending",
			input:     "-created_at",
			wantField: "created_at",
			wantDir:   SortDesc,
			wantError: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			result, err := ParseSort(tt.input)
			if tt.wantError {
				if err == nil {
					t.Error("Expected error but got nil")
				}
			} else {
				if err != nil {
					t.Errorf("Unexpected error: %v", err)
				}
				if result.Field != tt.wantField {
					t.Errorf("Field = %s, want %s", result.Field, tt.wantField)
				}
				if result.Direction != tt.wantDir {
					t.Errorf("Direction = %s, want %s", result.Direction, tt.wantDir)
				}
			}
		})
	}
}

func TestSortField_String(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		field    SortField
		expected string
	}{
		{"ascending", SortField{Field: "name", Direction: SortAsc}, "name"},
		{"descending", SortField{Field: "created_at", Direction: SortDesc}, "-created_at"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if tt.field.String() != tt.expected {
				t.Errorf("String() = %s, want %s", tt.field.String(), tt.expected)
			}
		})
	}
}

func TestSortField_SQLOrderBy(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		field    SortField
		expected string
	}{
		{"ascending", SortField{Field: "name", Direction: SortAsc}, "name ASC"},
		{"descending", SortField{Field: "created_at", Direction: SortDesc}, "created_at DESC"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if tt.field.SQLOrderBy() != tt.expected {
				t.Errorf("SQLOrderBy() = %s, want %s", tt.field.SQLOrderBy(), tt.expected)
			}
		})
	}
}

func TestFilterBuilder(t *testing.T) {
	t.Parallel()

	fb := NewFilterBuilder().
		AddEq("status", "active").
		AddLike("name", "test").
		AddIn("type", []any{"heavy", "light"})

	filters := fb.Build()
	if len(filters) != 3 {
		t.Errorf("Expected 3 filters, got %d", len(filters))
	}

	sql, args := fb.ToSQL()
	expectedSQL := "WHERE status = $1 AND name ILIKE $2 AND type IN $3"
	if sql != expectedSQL {
		t.Errorf("SQL = %s, want %s", sql, expectedSQL)
	}
	if len(args) != 3 {
		t.Errorf("Expected 3 args, got %d", len(args))
	}
	if args[0] != "active" {
		t.Errorf("Arg 0 = %v, want 'active'", args[0])
	}
	if args[1] != "%test%" {
		t.Errorf("Arg 1 = %v, want '%%test%%'", args[1])
	}
}

func TestFilterBuilder_Empty(t *testing.T) {
	t.Parallel()

	fb := NewFilterBuilder()
	sql, args := fb.ToSQL()
	if sql != "" {
		t.Errorf("Empty filter should return empty SQL, got %s", sql)
	}
	if args != nil {
		t.Error("Empty filter should return nil args")
	}
}
