-- File: dml/01_insert_catalogs.sql
-- Inserts currencies and election types

INSERT INTO currency (
currency_code,
currency_name,
currency_symbol,
decimal_precision,
is_active
) VALUES (
'PEN',
'Peruvian Sol',
'S/',
2,
'Y'
);

INSERT INTO currency (
currency_code,
currency_name,
currency_symbol,
decimal_precision,
is_active
) VALUES (
'USD',
'US Dollar',
'$',
2,
'Y'
);

INSERT INTO currency (
currency_code,
currency_name,
currency_symbol,
decimal_precision,
is_active
) VALUES (
'EUR',
'Euro',
'€',
2,
'Y'
);

INSERT INTO election_type (
type_code,
type_name,
voting_modality,
max_choices_per_vote,
allow_blank_vote,
is_active
) VALUES (
'UNIVERSITY_RECTOR',
'University Rector Election',
'CANDIDATE',
1,
'Y',
'Y'
);

INSERT INTO election_type (
type_code,
type_name,
voting_modality,
max_choices_per_vote,
allow_blank_vote,
is_active
) VALUES (
'INSTITUTIONAL_CONSULT',
'Institutional Consultation',
'OPTION',
1,
'N',
'Y'
);

INSERT INTO election_type (
type_code,
type_name,
voting_modality,
max_choices_per_vote,
allow_blank_vote,
is_active
) VALUES (
'CORPORATE_INTERNAL',
'Corporate Internal Election',
'CANDIDATE',
1,
'Y',
'Y'
);

COMMIT;
