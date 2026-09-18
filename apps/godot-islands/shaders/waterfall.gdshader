shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, unshaded;

uniform vec4 white : source_color = vec4(0.86, 0.93, 0.96, 1.0);
uniform vec4 mist : source_color = vec4(0.55, 0.7, 0.78, 1.0);

void fragment() {
	float y = fract(UV.y * 2.4 - TIME * 0.85);
	float streaks = smoothstep(0.15, 0.7, sin(UV.x * 40.0 + TIME * 2.0) * 0.5 + 0.5);
	ALBEDO = mix(mist.rgb, white.rgb, y * 0.7 + streaks * 0.3);
	ALPHA = 0.78;
}
