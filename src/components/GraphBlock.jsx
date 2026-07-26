import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import './GraphBlock.css'

const TYPE_COLORS = {
  company: 'var(--chart-1)',
  product: 'var(--chart-2)',
  person: 'var(--chart-3)',
  market: '#0ea5e9',
  partner: '#8b5cf6',
  competitor: '#ef4444',
  customer: '#14b8a6',
  supplier: '#ec4899',
  investor: '#6366f1',
  subsidiary: '#84cc16',
}
const FALLBACK_COLOR = '#9ca3af'
const SHARED_COLOR = '#f59e0b'
const WIDTH = 640
const HEIGHT = 440

function colorFor(type) {
  return TYPE_COLORS[type] || FALLBACK_COLOR
}

function GraphBlock({ spec, raw }) {
  const svgRef = useRef(null)
  const tooltipRef = useRef(null)
  const d3Ref = useRef(null)
  const [types, setTypes] = useState(() => new Set())
  const [hiddenTypes, setHiddenTypes] = useState(() => new Set())
  const [focusedId, setFocusedId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  const isValid =
    spec &&
    Array.isArray(spec.nodes) &&
    spec.nodes.length > 0 &&
    Array.isArray(spec.edges)

  const nodesData = useMemo(
    () => (isValid ? spec.nodes.map((n) => ({ ...n })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec],
  )
  const edgesData = useMemo(
    () => (isValid ? spec.edges.map((e) => ({ ...e })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec],
  )

  useEffect(() => {
    if (!isValid) {
      if (raw) {
        // eslint-disable-next-line no-console
        console.warn('[Graph] Could not parse graph block, skipping render:', raw)
      }
      return
    }

    const allTypes = new Set(nodesData.map((n) => n.type || 'other'))
    setTypes(allTypes)
    setHiddenTypes(new Set())
    setFocusedId(null)

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const zoomLayer = svg.append('g').attr('class', 'zoom-layer')

    const sizeExtent = d3.extent(nodesData, (n) => Number(n.size) || 10)
    const radiusScale = d3
      .scaleSqrt()
      .domain([sizeExtent[0] || 1, sizeExtent[1] || 100])
      .range([9, 34])
      .clamp(true)
    const radiusFor = (n) => (n.type === 'company' ? Math.max(radiusScale(Number(n.size) || 10), 26) : radiusScale(Number(n.size) || 10))

    const linkSel = zoomLayer
      .append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(edgesData)
      .join('line')
      .attr('class', (d) => (d.shared ? 'graph-link graph-link-shared' : 'graph-link'))

    const nodeGroup = zoomLayer.append('g').attr('class', 'nodes').selectAll('g').data(nodesData).join('g').attr('class', 'graph-node')

    nodeGroup
      .append('circle')
      .attr('r', radiusFor)
      .attr('fill', (d) => colorFor(d.type))
      .attr('class', (d) => (d.company === 'both' ? 'graph-circle graph-circle-shared' : 'graph-circle'))

    nodeGroup
      .append('text')
      .attr('class', 'graph-label')
      .attr('dy', (d) => radiusFor(d) + 13)
      .attr('text-anchor', 'middle')
      .text((d) => d.label)

    const tooltip = d3.select(tooltipRef.current)

    nodeGroup
      .on('mouseenter', (event, d) => {
        const connectionCount = edgesData.filter((e) => e.source === d.id || e.source?.id === d.id || e.target === d.id || e.target?.id === d.id).length
        tooltip
          .style('opacity', 1)
          .html(
            `<strong>${d.label}</strong><br/>${d.type || 'node'}${d.company ? ` · ${d.company === 'both' ? 'shared' : 'Company ' + d.company}` : ''}<br/>${connectionCount} connection${connectionCount === 1 ? '' : 's'}`,
          )
      })
      .on('mousemove', (event) => {
        const [x, y] = d3.pointer(event, svgRef.current.parentElement)
        tooltip.style('left', `${x + 14}px`).style('top', `${y + 10}px`)
      })
      .on('mouseleave', () => {
        tooltip.style('opacity', 0)
      })
      .on('click', (event, d) => {
        setFocusedId((prev) => (prev === d.id ? null : d.id))
      })

    linkSel
      .on('mouseenter', (event, d) => {
        tooltip.style('opacity', 1).html(`<em>${d.label || 'related to'}</em>`)
      })
      .on('mousemove', (event) => {
        const [x, y] = d3.pointer(event, svgRef.current.parentElement)
        tooltip.style('left', `${x + 14}px`).style('top', `${y + 10}px`)
      })
      .on('mouseleave', () => {
        tooltip.style('opacity', 0)
      })

    const drag = d3
      .drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.25).restart()
        d.fx = d.x
        d.fy = d.y
      })
      .on('drag', (event, d) => {
        d.fx = event.x
        d.fy = event.y
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0)
        d.fx = null
        d.fy = null
      })
    nodeGroup.call(drag)

    const zoomBehavior = d3
      .zoom()
      .scaleExtent([0.35, 3])
      .on('zoom', (event) => {
        zoomLayer.attr('transform', event.transform)
      })
    svg.call(zoomBehavior)

    const simulation = d3
      .forceSimulation(nodesData)
      .force(
        'link',
        d3
          .forceLink(edgesData)
          .id((d) => d.id)
          .distance(95)
          .strength(0.55),
      )
      .force('charge', d3.forceManyBody().strength(-240))
      .force('center', d3.forceCenter(WIDTH / 2, HEIGHT / 2))
      .force(
        'collision',
        d3.forceCollide().radius((d) => radiusFor(d) + 14),
      )

    simulation.on('tick', () => {
      linkSel
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y)
      nodeGroup.attr('transform', (d) => `translate(${d.x},${d.y})`)
    })

    d3Ref.current = { svg, zoomLayer, nodeGroup, linkSel, simulation, zoomBehavior, radiusFor }

    return () => {
      simulation.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodesData, edgesData, isValid])

  useEffect(() => {
    const ref = d3Ref.current
    if (!ref) return
    const { nodeGroup, linkSel } = ref

    const idOf = (v) => (typeof v === 'object' ? v.id : v)
    const connected = new Set()
    if (focusedId) {
      connected.add(focusedId)
      edgesData.forEach((e) => {
        if (idOf(e.source) === focusedId) connected.add(idOf(e.target))
        if (idOf(e.target) === focusedId) connected.add(idOf(e.source))
      })
    }

    const search = searchTerm.trim().toLowerCase()

    nodeGroup.attr('opacity', (d) => {
      if (hiddenTypes.has(d.type || 'other')) return 0
      if (focusedId) return connected.has(d.id) ? 1 : 0.12
      if (search && !d.label.toLowerCase().includes(search)) return 0.12
      return 1
    })
    nodeGroup.select('circle').attr('class', (d) => {
      const base = d.company === 'both' ? 'graph-circle graph-circle-shared' : 'graph-circle'
      const isSearchMatch = search && d.label.toLowerCase().includes(search)
      return isSearchMatch ? `${base} graph-circle-match` : base
    })

    linkSel.attr('opacity', (d) => {
      const sId = idOf(d.source)
      const tId = idOf(d.target)
      if (hiddenTypes.size) {
        const sNode = nodesData.find((n) => n.id === sId)
        const tNode = nodesData.find((n) => n.id === tId)
        if ((sNode && hiddenTypes.has(sNode.type || 'other')) || (tNode && hiddenTypes.has(tNode.type || 'other'))) return 0
      }
      if (focusedId) return sId === focusedId || tId === focusedId ? 1 : 0.06
      return 1
    })
  }, [focusedId, hiddenTypes, searchTerm, nodesData, edgesData])

  function handleSearchSubmit(e) {
    e.preventDefault()
    const search = searchTerm.trim().toLowerCase()
    if (!search) return
    const match = nodesData.find((n) => n.label.toLowerCase().includes(search))
    if (!match || !d3Ref.current) return
    setFocusedId(match.id)

    const { svg, zoomBehavior } = d3Ref.current
    const k = 1.3
    svg
      .transition()
      .duration(500)
      .call(zoomBehavior.transform, d3.zoomIdentity.translate(WIDTH / 2 - match.x * k, HEIGHT / 2 - match.y * k).scale(k))
  }

  function toggleType(type) {
    setHiddenTypes((prev) => {
      const next = new Set(prev)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  if (!isValid) return null

  return (
    <figure className="graph-block">
      <div className="graph-toolbar">
        <form className="graph-search" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            placeholder="Search a node…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </form>
        <div className="graph-legend">
          {[...types].sort().map((type) => (
            <button
              type="button"
              key={type}
              className={`graph-legend-item${hiddenTypes.has(type) ? ' is-hidden' : ''}`}
              onClick={() => toggleType(type)}
            >
              <span className="graph-swatch" style={{ background: colorFor(type) }} />
              {type}
            </button>
          ))}
          <span className="graph-legend-item graph-legend-shared">
            <span className="graph-swatch" style={{ background: SHARED_COLOR }} />
            shared
          </span>
        </div>
      </div>

      <div className="graph-canvas">
        <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Company relationship graph" />
        <div className="graph-tooltip" ref={tooltipRef} />
      </div>
      <p className="graph-hint">Drag nodes, scroll to zoom, click a node to trace its connections.</p>
    </figure>
  )
}

export default GraphBlock
