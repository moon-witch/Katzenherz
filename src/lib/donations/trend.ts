import { init, use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
use([LineChart, GridComponent, SVGRenderer])
export function plot(node: HTMLElement, select: (index: number) => void) {
  const chart = init(node, undefined, { renderer: 'svg' })
  chart.getZr().on('click', ({ offsetX, offsetY }) => {
    const pixel = [offsetX, offsetY]
    if (chart.containPixel({ gridIndex: 0 }, pixel))
      select(Math.round(chart.convertFromPixel({ gridIndex: 0 }, pixel)[0]))
  })
  chart.on('click', 'series.line', (e) => select(e.dataIndex))
  const observer = new ResizeObserver(() => chart.resize())
  observer.observe(node)
  return {
    dispose() {
      observer.disconnect()
      chart.dispose()
    },
    draw(labels: string[], values: number[], active: number) {
      chart.setOption({
        animation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        animationDuration: 550,
        animationDurationUpdate: 310,
        animationEasingUpdate: 'cubicOut',
        grid: { top: 18, left: 10, right: 17, bottom: 4, containLabel: true },
        textStyle: { fontFamily: 'Nunito, sans-serif', color: '#425b50' },
        xAxis: {
          type: 'category',
          data: labels,
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: { hideOverlap: true, color: '#425b50', margin: 14 },
        },
        yAxis: {
          type: 'value',
          splitNumber: 4,
          minInterval: 0.01,
          axisLabel: {
            color: '#425b50',
            formatter: (v: number) =>
              new Intl.NumberFormat('de-CH', { notation: 'compact' }).format(v),
          },
          splitLine: { lineStyle: { color: '#eadfd3', type: 'dashed' } },
        },
        series: [
          {
            type: 'line',
            symbol: 'circle',
            showAllSymbol: true,
            lineStyle: { width: 3, color: '#ad324f' },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: '#e9a1af' },
                  { offset: 1, color: '#fffaf3' },
                ],
              },
            },
            data: values.map((value, i) => ({
              value,
              symbolSize: i === active ? 14 : values.length > 30 ? 4 : 8,
              itemStyle: {
                color: i === active ? '#233e34' : '#ad324f',
                borderColor: '#fff',
                borderWidth: i === active ? 3 : 1,
              },
            })),
          },
        ],
      })
    },
  }
}
