shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_lambert_wrap, specular_schlick_ggx;

uniform vec4 albedo : source_color = vec4(0.72, 0.66, 0.55, 1.0);
uniform sampler2D albedo_tex : source_color, hint_default_white;
uniform float roughness : hint_range(0.0, 1.0) = 0.7;
uniform float metallic : hint_range(0.0, 1.0) = 0.0;
uniform float wet : hint_range(0.0, 1.0) = 0.0;
uniform float uv_scale = 1.0;
uniform float wind = 0.0;
uniform float emission_energy = 0.0;
uniform vec4 emission_color : source_color = vec4(1.0, 0.72, 0.35, 1.0);

void vertex() {
	float sway = wind * max(VERTEX.y, 0.0);
	VERTEX.x += sin(TIME * 1.12 + VERTEX.z * 0.45 + VERTEX.x * 0.2) * sway * 0.05;
	VERTEX.z += cos(TIME * 0.88 + VERTEX.x * 0.35) * sway * 0.032;
}

void fragment() {
	vec2 uv = UV * uv_scale;
	vec3 tex = texture(albedo_tex, uv).rgb;
	float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
	ALBEDO = albedo.rgb * tex * (0.93 + grain * 0.09);
	ROUGHNESS = mix(roughness, 0.11, wet);
	METALLIC = metallic + wet * 0.07;
	SPECULAR = mix(0.35, 0.7, wet);
	EMISSION = emission_color.rgb * emission_energy;
}
