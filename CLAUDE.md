# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A simple PHP/MySQL web application (UI in Czech) with user authentication and a personal task manager. Served via Apache from `/var/www/html/test/`.

## Database Setup

```bash
mysql -u root < schema.sql
```

Database credentials are hardcoded in `db.php`: host `localhost`, db `test_db`, user `root`, no password.

## Architecture

All files mix PHP logic with inline HTML/CSS (no framework, no templating engine):

- `db.php` — PDO connection; `require`d by all other PHP files
- `login.php` — Sets `$_SESSION['user_id']` and `$_SESSION['user_name']` on success, redirects to `system.php`
- `register.php` — Hashes passwords with `password_hash()`
- `logout.php` — Destroys session, redirects to `login.php`
- `system.php` — Auth-gated dashboard; add task via POST, delete via GET `?delete=<id>`

All pages share the same CSS design tokens (`--primary: #4f46e5`, `--bg: #f3f4f6`).
