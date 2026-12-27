# Catalog: agents ↔ skills

Canonical names. The validator checks every reference against `agents/` and `skills/`.

## Skills by category (77)

| Category | Skills |
|---|---|
| product-intelligence | product-discovery, product-research, reverse-engineering, rea-analysis, requirements-analysis, architecture-planning, competitive-product-analysis, existing-project-audit, rust-modernization, craft-anything-analysis, spec-driven-development |
| software-engineering | frontend-development, backend-development, fullstack-development, database-engineering, api-development, integration-engineering, authentication-and-authorization, mobile-development, desktop-development, cross-platform-development, library-docs-lookup, react-patterns, llm-grounding, llm-integration, modern-web-platform |
| design | ui-ux-design, design-system-engineering, accessibility-engineering, frontend-polish, interaction-design, responsive-design, motion-design, visual-regression, commerce-ux, dashboard-ui, frontend-design-direction, scroll-storytelling, reference-analysis, reference-discovery, reference-inspection, exact-recreation-briefs |
| creative-production | threejs-production, blender-production, 3d-product-production, remotion-production, video-editing, sound-design, visual-effects, asset-pipeline, creative-direction |
| quality | testing-and-qa, browser-automation, api-testing, security-audit, performance-optimization, regression-prevention, production-readiness, code-review, chrome-devtools-debugging, playwright-cli-testing, systematic-debugging, design-critique, llm-evals |
| delivery | infrastructure-engineering, deployment, release-management, documentation, environment-management, ci-cd, observability |
| efficiency | token-optimization, context-management, persistent-project-memory, parallel-agent-coordination, codebase-intelligence, repository-mapping, terminal-output-optimization |

`rust-modernization` and `observability` were added beyond the bootstrap brief: section 13
(Rust modernisation) and the monitoring-agent each need a dedicated, non-placeholder skill.

## Agents → skills

| Agent | Required | Optional |
|---|---|---|
| orchestrator | parallel-agent-coordination, context-management, requirements-analysis, code-review | token-optimization, persistent-project-memory, codebase-intelligence, repository-mapping, existing-project-audit, production-readiness, terminal-output-optimization, spec-driven-development |
| product-director | product-discovery, requirements-analysis | competitive-product-analysis, product-research, spec-driven-development, reference-discovery |
| research-agent | product-research, competitive-product-analysis | reverse-engineering, codebase-intelligence, rea-analysis, craft-anything-analysis |
| architecture-agent | architecture-planning, api-development | database-engineering, cross-platform-development, rust-modernization, existing-project-audit, spec-driven-development |
| ux-agent | ui-ux-design, interaction-design, accessibility-engineering | responsive-design, design-system-engineering, dashboard-ui, commerce-ux, visual-regression, reference-analysis, modern-web-platform |
| frontend-agent | frontend-development, responsive-design, accessibility-engineering | frontend-polish, interaction-design, fullstack-development, browser-automation, playwright-cli-testing, chrome-devtools-debugging, library-docs-lookup, systematic-debugging, react-patterns, dashboard-ui, commerce-ux, scroll-storytelling, modern-web-platform, exact-recreation-briefs |
| backend-agent | backend-development, api-development, authentication-and-authorization | fullstack-development, database-engineering, rust-modernization, library-docs-lookup, systematic-debugging, llm-integration, llm-grounding |
| mobile-agent | mobile-development, cross-platform-development | accessibility-engineering, responsive-design, library-docs-lookup |
| desktop-agent | desktop-development, cross-platform-development | rust-modernization |
| database-agent | database-engineering | performance-optimization, regression-prevention |
| integration-agent | integration-engineering, api-development | authentication-and-authorization, api-testing, library-docs-lookup, llm-integration |
| threejs-agent | threejs-production, 3d-product-production | asset-pipeline, performance-optimization, motion-design, scroll-storytelling |
| blender-agent | blender-production, asset-pipeline | 3d-product-production, creative-direction |
| motion-agent | motion-design, interaction-design | visual-effects, accessibility-engineering, scroll-storytelling, reference-analysis, modern-web-platform, exact-recreation-briefs |
| video-agent | remotion-production, video-editing | sound-design, visual-effects, creative-direction, asset-pipeline |
| infrastructure-agent | infrastructure-engineering, ci-cd, environment-management | deployment |
| monitoring-agent | observability | production-readiness, performance-optimization |
| security-agent | security-audit, authentication-and-authorization | code-review, reverse-engineering, rea-analysis, craft-anything-analysis, llm-grounding |
| performance-agent | performance-optimization | rust-modernization, browser-automation, chrome-devtools-debugging, systematic-debugging |
| qa-agent | testing-and-qa, browser-automation, regression-prevention | api-testing, visual-regression, accessibility-engineering, playwright-cli-testing, chrome-devtools-debugging, systematic-debugging, craft-anything-analysis, llm-evals |
| release-agent | release-management, deployment, production-readiness | ci-cd |
| documentation-agent | documentation | repository-mapping |
| design-director | frontend-design-direction, ui-ux-design, design-system-engineering | design-critique, creative-direction, motion-design, commerce-ux, dashboard-ui, reference-discovery, reference-analysis, exact-recreation-briefs, craft-anything-analysis |
| frontend-qa-reviewer | playwright-cli-testing, design-critique, accessibility-engineering | chrome-devtools-debugging, visual-regression, performance-optimization, browser-automation, reference-analysis, exact-recreation-briefs, craft-anything-analysis |
| ai-engineer | llm-integration, llm-grounding, llm-evals | library-docs-lookup, api-development, security-audit, integration-engineering, database-engineering |
| reference-inspector | reference-inspection | playwright-cli-testing, chrome-devtools-debugging, design-critique, scroll-storytelling, craft-anything-analysis |
| reference-researcher | reference-discovery, reference-analysis | reference-inspection, library-docs-lookup, product-research, competitive-product-analysis |
