import { test } from 'node:test'
import assert from 'node:assert/strict'
import { missingHomepageAnchors } from '../check-homepage-anchors.mjs'
test('accepts matching same-page fragments',()=>assert.deepEqual(missingHomepageAnchors('<a href="#demo">Demo</a><a href="/#docs">Docs</a><section id="demo"></section><a name="docs"></a>'),[]))
test('reports missing anchors and ignores unrelated external links',()=>assert.deepEqual(missingHomepageAnchors('<a href="#missing">Go</a><a href="https://example.org/#remote">Remote</a><div data-id="missing"></div>'),['missing']))
