#!/usr/bin/env tsx
// @nx-target-name: serve
import { DOMAIN_NAME } from '@waiting-room/core';

// The admission loop arrives in PER-8.
console.log(`[${DOMAIN_NAME}] admitter started`);
