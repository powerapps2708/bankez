class_name PaintedPlace
extends Object

const Art := preload("res://scripts/tp/Art3D.gd")
const WIND := preload("res://shaders/painterly.gdshader")


static func leaf_wind(file: String, strength: float = 0.9) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = WIND
	m.set_shader_parameter("albedo", Color(0.85, 0.92, 0.78))
	m.set_shader_parameter("albedo_tex", Art.tex(file))
	m.set_shader_parameter("roughness", 0.78)
	m.set_shader_parameter("wet", 0.25)
	m.set_shader_parameter("uv_scale", 1.15)
	m.set_shader_parameter("wind", strength)
	return m


static func puff(parent: Node3D, amount: int, life: float, extents: Vector3, dir: Vector3, speed: float, color: Color, scale: Vector2, pos: Vector3, grav: Vector3) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = GameState.particle_amount(amount)
	p.lifetime = life
	p.emitting = true
	p.position = pos
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = extents
	mat.direction = dir
	mat.spread = 10.0
	mat.initial_velocity_min = speed
	mat.initial_velocity_max = speed + 0.5
	mat.gravity = grav
	mat.scale_min = scale.x
	mat.scale_max = scale.y
	mat.color = color
	p.process_material = mat
	var mesh := QuadMesh.new()
	mesh.size = Vector2(0.12, 0.12)
	var draw := StandardMaterial3D.new()
	draw.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.albedo_color = color
	draw.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	draw.cull_mode = BaseMaterial3D.CULL_DISABLED
	mesh.material = draw
	p.draw_pass_1 = mesh
	parent.add_child(p)
	return p


static func cottage(parent: Node3D) -> AABB:
	var root := Node3D.new()
	root.name = "Cottage"
	root.position = Vector3(-5.6, 0.0, 9.5)
	root.rotation.y = -PI * 0.5
	parent.add_child(root)
	var plaster := Art.wrap("tex_plaster.png", 0.68, 1.6, 0.38)
	plaster.albedo_color = Color(0.22, 0.18, 0.15)
	var wood := Art.wrap("tex_wood.png", 0.55, 1.8, 0.4)
	var stone := Art.wrap("tex_plaster.png", 0.52, 1.4, 0.48)
	stone.albedo_color = Color(0.45, 0.4, 0.36)
	Art.box(root, Vector3(5.0, 0.16, 5.2), Vector3(-0.2, 0.1, 0), wood)
	Art.box_body(root, Vector3(0, 0.04, 0), Vector3(5.2, 0.18, 5.6))
	var t := 0.26
	Art.box_body(root, Vector3(-2.48, 1.52, 0), Vector3(t, 2.75, 5.6))
	Art.box_body(root, Vector3(0, 1.52, -2.68), Vector3(5.2, 2.75, t))
	Art.box_body(root, Vector3(0, 1.52, 2.68), Vector3(5.2, 2.75, t))
	Art.box_body(root, Vector3(2.48, 1.52, -1.35), Vector3(t, 2.75, 2.55))
	Art.box_body(root, Vector3(2.48, 1.52, 2.12), Vector3(t, 2.75, 1.15))
	Art.box_body(root, Vector3(2.48, 2.52, 0.9), Vector3(t, 0.7, 1.35))
	Art.box(root, Vector3(t, 2.55, 5.2), Vector3(-2.32, 1.45, 0), plaster)
	Art.box(root, Vector3(3.4, 2.55, t), Vector3(-0.7, 1.45, -2.5), plaster)
	Art.box(root, Vector3(3.4, 2.55, t), Vector3(-0.7, 1.45, 2.5), plaster)
	Art.picture(root, "house_thatch_a.png", Vector2(5.8, 6.4), Vector3(2.66, 2.72, 0), -PI * 0.5)
	Art.box_body(root, Vector3(0, 3.25, 0), Vector3(5.4, 0.55, 5.4))
	# Three stone steps matching the painting, then the room
	for i in 3:
		var s := 1.15 - float(i) * 0.12
		Art.box(root, Vector3(0.55, 0.12, s), Vector3(2.95 + float(i) * 0.22, 0.1 + float(i) * 0.11, 0.9), stone)
		Art.box_body(root, Vector3(2.95 + float(i) * 0.22, 0.1 + float(i) * 0.11, 0.9), Vector3(0.55, 0.12, s))
	# Inside: the inn painting is the far wall you look at as you enter
	Art.picture(root, "inn_interior.png", Vector2(4.8, 2.9), Vector3(-2.3, 1.58, 0), PI * 0.5)
	var rug := StandardMaterial3D.new()
	rug.albedo_color = Color(0.55, 0.18, 0.16)
	rug.roughness = 0.85
	Art.box(root, Vector3(2.4, 0.03, 1.8), Vector3(0.15, 0.23, 0.05), rug)
	var glow := StandardMaterial3D.new()
	glow.albedo_color = Color(1.0, 0.78, 0.42)
	glow.emission_enabled = true
	glow.emission = Color(1.0, 0.72, 0.34)
	glow.emission_energy_multiplier = 2.6
	Art.box(root, Vector3(0.05, 0.78, 0.95), Vector3(2.5, 1.48, -0.85), glow)
	# Stairs along the right wall, up to a loft
	for i in 8:
		Art.box(root, Vector3(0.42, 0.11, 1.15), Vector3(1.35 - float(i) * 0.38, 0.22 + float(i) * 0.22, -1.72), wood)
	var ramp := StaticBody3D.new()
	ramp.position = Vector3(0.05, 1.02, -1.72)
	ramp.rotation.z = -0.52
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(3.3, 0.12, 1.1)
	col.shape = shape
	ramp.add_child(col)
	root.add_child(ramp)
	Art.box(root, Vector3(2.15, 0.12, 2.2), Vector3(-1.45, 1.98, -1.35), wood)
	Art.box_body(root, Vector3(-1.45, 1.98, -1.35), Vector3(2.15, 0.12, 2.2))
	Art.box(root, Vector3(0.08, 0.85, 2.2), Vector3(-0.45, 2.42, -1.35), wood)
	var lamp := OmniLight3D.new()
	lamp.light_color = Color(1.0, 0.72, 0.4)
	lamp.light_energy = 2.5
	lamp.omni_range = 7.0
	lamp.position = Vector3(1.5, 1.65, -0.7)
	root.add_child(lamp)
	var inside := OmniLight3D.new()
	inside.light_color = Color(1.0, 0.68, 0.36)
	inside.light_energy = 1.7
	inside.omni_range = 5.8
	inside.position = Vector3(0.1, 1.55, 0.15)
	root.add_child(inside)
	var fire := OmniLight3D.new()
	fire.light_color = Color(1.0, 0.5, 0.22)
	fire.light_energy = 1.4
	fire.omni_range = 4.2
	fire.position = Vector3(-1.7, 1.1, -1.15)
	root.add_child(fire)
	puff(root, 10, 3.4, Vector3(0.05, 0.04, 0.05), Vector3(0.04, 1, 0.02), 0.3, Color(0.55, 0.58, 0.62, 0.38), Vector2(0.45, 1.1), Vector3(-1.6, 4.0, 0.15), Vector3(0.04, 0.32, 0.02))
	puff(root, 14, 0.8, Vector3(1.5, 0.02, 0.05), Vector3(0.05, -1, 0), 1.4, Color(0.72, 0.84, 0.92, 0.4), Vector2(0.04, 0.1), Vector3(0.3, 3.15, 2.35), Vector3(0, -9, 0))
	return AABB(Vector3(-8.5, 0, 6.6), Vector3(5.9, 3.5, 5.8))


static func under_tree(parent: Node3D, pos: Vector3, tree_scale := 1.0) -> void:
	var root := Node3D.new()
	root.position = pos
	root.scale = Vector3(tree_scale, tree_scale, tree_scale)
	parent.add_child(root)
	var moss := Art.mat("tree_moss.png", 0.74)
	Art.picture(root, "tree_moss.png", Vector2(4.8, 7.0), Vector3(0, 3.2, 0), 0.0)
	Art.picture(root, "tree_moss.png", Vector2(4.8, 7.0), Vector3(0, 3.2, 0), PI * 0.5)
	for i in 12:
		var a := float(i) * TAU / 12.0
		var reach := 0.95 + float(i % 3) * 0.22
		var mi := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2(2.35, 2.05)
		mi.mesh = q
		mi.material_override = moss
		mi.position = Vector3(cos(a) * reach, 3.45 + float(i % 4) * 0.18, sin(a) * reach)
		mi.rotation = Vector3(-1.12, a + 0.15, 0.08)
		root.add_child(mi)
	for j in 7:
		var hang := MeshInstance3D.new()
		var hq := QuadMesh.new()
		hq.size = Vector2(0.55, 1.65)
		hang.mesh = hq
		hang.material_override = moss
		var ha := float(j) * TAU / 7.0 + 0.4
		hang.position = Vector3(cos(ha) * 0.85, 2.85, sin(ha) * 0.85)
		hang.rotation.y = ha
		root.add_child(hang)
	Art.box_body(root, Vector3(0, 1.15, 0), Vector3(0.85, 2.3, 0.85))
	if tree_scale >= 0.95:
		puff(root, 12, 4.0, Vector3(1.15, 0.15, 1.15), Vector3(0.18, -0.22, 0.04), 0.2, Color(0.28, 0.42, 0.18, 0.65), Vector2(0.08, 0.18), Vector3(0, 3.5, 0), Vector3(0.1, -1.3, 0.04))
		puff(root, 16, 1.05, Vector3(1.5, 0.04, 1.5), Vector3(0.05, -1, 0), 1.25, Color(0.7, 0.82, 0.9, 0.32), Vector2(0.04, 0.1), Vector3(0, 3.25, 0), Vector3(0, -8, 0))


static func plank_bridge(parent: Node3D, pos: Vector3) -> void:
	var root := Node3D.new()
	root.position = pos
	parent.add_child(root)
	var wood := Art.wrap("tex_wood.png", 0.48, 2.4, 0.65)
	wood.albedo_texture = Art.tex("bridge_wood.png")
	for i in 8:
		Art.box(root, Vector3(5.2, 0.14, 0.38), Vector3(0, 0.32, -1.35 + float(i) * 0.4), wood)
	Art.box(root, Vector3(0.12, 0.72, 3.2), Vector3(-2.5, 0.7, 0), wood)
	Art.box(root, Vector3(0.12, 0.72, 3.2), Vector3(2.5, 0.7, 0), wood)
	Art.box_body(root, Vector3(0, 0.28, 0), Vector3(5.0, 0.36, 3.2))
