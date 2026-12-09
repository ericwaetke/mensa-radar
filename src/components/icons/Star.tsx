import { VoidComponent } from 'solid-js'
import { IconProps } from './index'

type StarProps = IconProps & { filled?: boolean }

const Star: VoidComponent<StarProps> = (props) => (
	<svg
		width={props.size ?? 20}
		height={props.size ?? 20}
		viewBox='0 0 22 22'
		xmlns='http://www.w3.org/2000/svg'
		class={props.class}
		fill={props.filled ? 'currentColor' : 'none'}
		stroke='currentColor'>
		<path
			d='M11 1.51367L14.09 7.77367L21 8.78367L16 13.6537L17.18 20.5337L11 17.2837L4.82 20.5337L6 13.6537L1 8.78367L7.91 7.77367L11 1.51367Z'
			stroke-width='2'
			stroke-linecap='round'
			stroke-linejoin='round'
		/>
	</svg>
)

export default Star
