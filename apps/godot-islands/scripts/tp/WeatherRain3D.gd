class_name WeatherRain3D
extends Node3D

var target: Node3D
var _flash: OmniLight3D
var _timer := 0.0
var _next := 18.0


func setup(follow: Node3D) -> void:
	target = follow
	_drops("near", 70, 0.85, Vector3(7, 6, 7), 18.0, Vector2(0.016, 0.28), 0.5)
	_drops("mid", 48, 1.2, Vector3(14, 8, 14), 14.0, Vector2(0.028, 0.34), 0.32)
	_drops("far", 28, 1.6, Vector3(22, 10, 22), 11.0, Vector2(0.04, 0.4), 0.18)
	_mist()
	_splash()
	_flash = OmniLight3D.new()
	_flash.light_color = Color(0.82, 0.9, 1.0)
	_flash.light_energy = 0.0
	_flash.omni_range = 40.0
	_flash.position = Vector3(0, 8, 10)
	add_child(_flash)


func _drops(named: String, amount: int, life: float, extents: Vector3, speed: float, streak: Vector2, alpha: float) -> void:
	var rain := GPUParticles3D.new()
	rain.name = named
	rain.amount = GameState.particle_amount(amount)
	rain.lifetime = life
	rain.emitting = true
	rain.visibility_aabb = AABB(-extents, extents * 2.0)
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = extents
	mat.direction = Vector3(0.16, -1, 0.05)
	mat.spread = 2.2
	mat.initial_velocity_min = speed
	mat.initial_velocity_max = speed + 5.0
	mat.gravity = Vector3(0, -11, 0)
	mat.scale_min = 0.85
	mat.scale_max = 1.25
	mat.color = Color(0.8, 0.88, 0.96, alpha)
	rain.process_material = mat
	var mesh := QuadMesh.new()
	mesh.size = streak
	var draw := StandardMaterial3D.new()
	draw.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.albedo_color = Color(0.78, 0.86, 0.94, alpha)
	draw.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	draw.cull_mode = BaseMaterial3D.CULL_DISABLED
	mesh.material = draw
	rain.draw_pass_1 = mesh
	add_child(rain)


func _mist() -> void:
	var mist := GPUParticles3D.new()
	mist.name = "mist"
	mist.amount = GameState.particle_amount(16)
	mist.lifetime = 6.5
	mist.emitting = true
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(16, 2.2, 16)
	mat.direction = Vector3(0.25, 0.04, 0.08)
	mat.spread = 18.0
	mat.initial_velocity_min = 0.12
	mat.initial_velocity_max = 0.4
	mat.gravity = Vector3.ZERO
	mat.scale_min = 2.2
	mat.scale_max = 4.4
	mat.color = Color(0.7, 0.78, 0.84, 0.12)
	mist.process_material = mat
	var mesh := QuadMesh.new()
	mesh.size = Vector2(2.2, 1.3)
	var draw := StandardMaterial3D.new()
	draw.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.albedo_color = Color(0.68, 0.76, 0.82, 0.14)
	draw.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mesh.material = draw
	mist.draw_pass_1 = mesh
	mist.position = Vector3(0, 1.5, 8)
	add_child(mist)


func _splash() -> void:
	var splash := GPUParticles3D.new()
	splash.name = "splash"
	splash.amount = GameState.particle_amount(20)
	splash.lifetime = 0.45
	splash.emitting = true
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(3.5, 0.02, 3.5)
	mat.direction = Vector3(0, 1, 0)
	mat.spread = 50.0
	mat.initial_velocity_min = 0.15
	mat.initial_velocity_max = 0.55
	mat.gravity = Vector3(0, -4, 0)
	mat.scale_min = 0.04
	mat.scale_max = 0.09
	mat.color = Color(0.75, 0.85, 0.92, 0.35)
	splash.process_material = mat
	var mesh := SphereMesh.new()
	mesh.radius = 0.04
	mesh.height = 0.08
	mesh.radial_segments = 6
	mesh.rings = 3
	var draw := StandardMaterial3D.new()
	draw.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	draw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	draw.albedo_color = Color(0.78, 0.86, 0.92, 0.4)
	mesh.material = draw
	splash.draw_pass_1 = mesh
	splash.position = Vector3(0, 0.04, 0)
	add_child(splash)


func _process(delta: float) -> void:
	if target:
		global_position = target.global_position + Vector3(0, 6.2, 4)
	_timer += delta
	if _timer >= _next:
		_timer = 0.0
		_next = randf_range(14.0, 32.0)
		_lightning()
	if _flash and _flash.light_energy > 0.02:
		_flash.light_energy = maxf(_flash.light_energy - delta * 8.0, 0.0)


func _lightning() -> void:
	if _flash:
		_flash.light_energy = 6.8
