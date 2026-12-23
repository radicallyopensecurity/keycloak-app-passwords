#!/usr/bin/env bash

ldapadd -Y EXTERNAL -H ldapi:/// -f app-passwords.ldif
