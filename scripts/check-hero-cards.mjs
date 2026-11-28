import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const file = 'src/components/Hero.tsx'
const baseline = process.argv[2]
if (!baseline) throw new Error('Expected baseline Git revision')

function cards(source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const matches = []
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'map' && ts.isArrayLiteralExpression(node.expression.expression)) {
      const elements = node.expression.expression.elements
      if (elements.length && elements.every(ts.isObjectLiteralExpression)) {
        const result = elements.map(element => {
          const values = {}
          for (const property of element.properties) {
            if (ts.isPropertyAssignment(property) && property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
              if (property.name.text === 'icon' || property.name.text === 'href') values[property.name.text] = property.initializer.getText(tree)
            }
          }
          return values
        })
        if (result.every(item => item.icon && item.href)) matches.push(result)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  if (matches.length !== 1) throw new Error('Unable to identify the hero card list uniquely')
  return matches[0]
}

const original = cards(execFileSync('git', ['show', `${baseline}:${file}`], { encoding: 'utf8' }))
const current = cards(readFileSync(process.argv[3] || file, 'utf8'))
if (JSON.stringify(original) !== JSON.stringify(current)) {
  throw new Error(`Hero cards changed: ${JSON.stringify(original)} -> ${JSON.stringify(current)}`)
}
console.log(`Hero card structure preserved (${current.length} cards)`)
