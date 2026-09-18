shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled, diffuse_lambert_wrap, specular_schlick_ggx;

uniform vec4 deep : source_color = vec4(0.18, 0.38, 0.42, 1.0);
uniform vec4 foam : source_color = vec4(0.62, 0.82, 0.84, 1.0);
uniform float speed = 0.07;

void fragment() {
	vec2 uv = UV * 3.2;
	uv.x += TIME * speed;
	uv.y += sin(TIME * 0.55 + UV.x * 10.0) * 0.035;
	float n = sin(uv.x * 9.0 + TIME * 1.3) * 0.5 + cos(uv.y * 7.0 - TIME * 0.9) * 0.5;
	float r = sin(TIME * 2.4 + UV.x * 28.0 + UV.y * 22.0) * 0.08;
	ALBEDO = mix(deep.rgb, foam.rgb, clamp(n * 0.22 + 0.18 + r, 0.0, 1.0));
	ROUGHNESS = 0.08;
	METALLIC = 0.18;
	SPECULAR = 0.85;
}
