-- Only runs when creating the separate friends database for the first time.
\getenv game_password HUTAO_GAME_PASSWORD
CREATE ROLE hutao_game LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'game_password';
GRANT CONNECT ON DATABASE hutao TO hutao_game;
GRANT USAGE, CREATE ON SCHEMA public TO hutao_game;
