shader_type spatial;
render_mode blend_mix, depth_prepass_alpha, cull_disabled, diffuse_lambert_wrap, specular_schlick_ggx;

uniform sampler2D albedo_tex : source_color, hint_default_transparent;
uniform float roughness : hint_range(0.0, 1.0) = 0.72;
uniform vec4 hole = vec4(0.0);

void fragment() {
	if (hole.z > hole.x && UV.x > hole.x && UV.x < hole.z && UV.y > hole.y && UV.y < hole.w) {
		discard;
	}
	vec4 c = texture(albedo_tex, UV);
	if (c.a < 0.12) {
		discard;
	}
	ALBEDO = c.rgb;
	ALPHA = c.a;
	ROUGHNESS = roughness;
}
