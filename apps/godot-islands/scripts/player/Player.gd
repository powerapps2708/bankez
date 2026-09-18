class_name IslandPlayer
extends CharacterBody2D

const Draw := preload("res://scripts/core/Gfx.gd")
const SPEED := 176.0
const SCALE := 2.12

var move_vector := Vector2.ZERO
var facing := Vector2.UP
var locked := false
var moving := false

var _visual: Node2D
var _leg_l: Polygon2D
var _leg_r: Polygon2D
var _arm_l: Polygon2D
var _arm_r: Polygon2D
var _torso: Polygon2D
var _coat: Polygon2D
var _pack: Polygon2D
var _head: Polygon2D
var _hair: Polygon2D
var _phase := 0.0
var _splash: GPUParticles2D


func assemble() -> void:
	collision_layer = 1
	collision_mask = 1
	z_as_relative = false
	y_sort_enabled = true
	var col := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = 16
	col.shape = circle
	col.position = Vector2(0, 10)
	add_child(col)

	_visual = Node2D.new()
	_visual.name = "Visual"
	_visual.scale = Vector2(SCALE, SCALE)
	add_child(_visual)

	Draw.blob(_visual, Vector2(0, 20), 16, 6, Color(0.06, 0.08, 0.1, 0.38), 0)
	_leg_l = Draw.poly(_visual, PackedVector2Array([
		Vector2(-10, 6), Vector2(-2, 6), Vector2(-3, 21), Vector2(-12, 20),
	]), Color(0.22, 0.16, 0.2), 1)
	_leg_r = Draw.poly(_visual, PackedVector2Array([
		Vector2(2, 6), Vector2(10, 6), Vector2(12, 20), Vector2(3, 21),
	]), Color(0.18, 0.14, 0.18), 1)
	Draw.blob(_visual, Vector2(-8, 20), 7, 4, Color(0.28, 0.14, 0.1), 2)
	Draw.blob(_visual, Vector2(8, 20), 7, 4, Color(0.26, 0.13, 0.09), 2)
	_arm_l = Draw.poly(_visual, PackedVector2Array([
		Vector2(-16, -8), Vector2(-9, -10), Vector2(-11, 8), Vector2(-17, 7),
	]), Color(0.82, 0.34, 0.24), 3)
	_arm_r = Draw.poly(_visual, PackedVector2Array([
		Vector2(9, -10), Vector2(16, -8), Vector2(17, 7), Vector2(11, 8),
	]), Color(0.78, 0.3, 0.22), 3)
	_torso = Draw.poly(_visual, PackedVector2Array([
		Vector2(-13, 8), Vector2(13, 8), Vector2(12, -18), Vector2(-12, -18),
	]), Color(0.92, 0.42, 0.28), 4)
	_coat = Draw.poly(_visual, PackedVector2Array([
		Vector2(-15, 10), Vector2(-8, -6), Vector2(-13, -16), Vector2(-19, 6),
	]), Color(0.78, 0.32, 0.22), 5)
	Draw.poly(_visual, PackedVector2Array([
		Vector2(-8, -8), Vector2(8, -6), Vector2(6, 2), Vector2(-6, 0),
	]), Color(0.42, 0.55, 0.48), 6)
	_pack = Draw.poly(_visual, PackedVector2Array([
		Vector2(-19, 0), Vector2(-6, 2), Vector2(-7, -24), Vector2(-18, -26),
	]), Color(0.2, 0.46, 0.82), 6)
	Draw.blob(_visual, Vector2(-13, -12), 5, 3, Color(0.82, 0.66, 0.28), 7)
	_head = Draw.blob(_visual, Vector2(1, -28), 11, 11, Color(0.78, 0.55, 0.4), 8, 20)
	Draw.blob(_visual, Vector2(-3, -26), 2.4, 1.6, Color(0.22, 0.12, 0.1, 0.7), 9, 10)
	Draw.blob(_visual, Vector2(6, -26), 2.4, 1.6, Color(0.22, 0.12, 0.1, 0.7), 9, 10)
	Draw.blob(_visual, Vector2(4, -22), 3, 2, Color(0.86, 0.48, 0.4, 0.45), 9, 10)
	_hair = Draw.poly(_visual, PackedVector2Array([
		Vector2(-12, -30), Vector2(12, -30), Vector2(11, -42), Vector2(2, -48), Vector2(-10, -42),
	]), Color(0.18, 0.12, 0.14), 10)
	Draw.poly(_visual, PackedVector2Array([
		Vector2(-14, -32), Vector2(-6, -36), Vector2(-8, -28),
	]), Color(0.22, 0.14, 0.16), 11)

	_splash = GPUParticles2D.new()
	_splash.position = Vector2(0, 16)
	_splash.amount = 12
	_splash.lifetime = 0.45
	_splash.explosiveness = 0.12
	_splash.emitting = false
	var mat := ParticleProcessMaterial.new()
	mat.direction = Vector3(0, -1, 0)
	mat.spread = 50.0
	mat.initial_velocity_min = 18.0
	mat.initial_velocity_max = 42.0
	mat.gravity = Vector3(0, 90, 0)
	mat.scale_min = 0.4
	mat.scale_max = 1.0
	mat.color = Color(0.62, 0.76, 0.86, 0.5)
	_splash.process_material = mat
	add_child(_splash)


func _physics_process(delta: float) -> void:
	var keyboard := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	var dir := Vector2.ZERO if locked else (move_vector if move_vector.length() > 0.12 else keyboard)
	if dir.length() > 1.0:
		dir = dir.normalized()
	velocity = dir * SPEED
	moving = dir.length() > 0.08
	if moving:
		facing = dir.normalized()
	if abs(facing.x) > 0.18:
		_visual.scale.x = (-SCALE) if facing.x < 0.0 else SCALE
	move_and_slide()
	_animate(delta, moving)
	Sfx.step(moving and not locked, delta)
	if _splash:
		_splash.emitting = moving and GameState.location == "village" and GameState.quality == "high"


func _animate(delta: float, is_moving: bool) -> void:
	if is_moving:
		_phase += delta * 11.2
	else:
		_phase += delta * 1.5
	var swing := sin(_phase) * (8.0 if is_moving else 1.1)
	_leg_l.position.y = swing
	_leg_r.position.y = -swing
	_arm_l.position.y = -swing * 0.55
	_arm_r.position.y = swing * 0.55
	var bob := sin(_phase * (1.3 if is_moving else 0.5)) * (2.4 if is_moving else 1.0)
	_torso.position.y = bob
	_coat.position.y = bob
	_pack.position.y = bob * 0.85
	_head.position.y = bob * 0.45
	_hair.position.y = bob * 0.45


func set_joystick(v: Vector2) -> void:
	move_vector = v
