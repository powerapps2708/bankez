class_name WeatherEmber
extends Node2D

var target: Node2D


func setup(follow: Node2D) -> void:
	target = follow
	z_index = 70
	var sparks := GPUParticles2D.new()
	sparks.amount = mini(GameState.particle_amount(28), 28)
	sparks.lifetime = 1.6
	sparks.preprocess = 0.3
	sparks.position = Vector2(0, 40)
	sparks.visibility_rect = Rect2(-900, -700, 1800, 1400)
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(640, 40, 1)
	mat.direction = Vector3(0.05, -1, 0)
	mat.spread = 18.0
	mat.initial_velocity_min = 28.0
	mat.initial_velocity_max = 90.0
	mat.gravity = Vector3(12, -40, 0)
	mat.scale_min = 0.4
	mat.scale_max = 1.1
	mat.color = Color(1.0, 0.48, 0.14, 0.7)
	sparks.process_material = mat
	sparks.texture = Gfx.ember()
	add_child(sparks)


func set_active(on: bool) -> void:
	visible = on
	set_process(on)


func _process(_delta: float) -> void:
	if target:
		global_position = target.global_position
