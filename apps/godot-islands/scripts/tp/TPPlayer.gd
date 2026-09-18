class_name TPPlayer
extends CharacterBody3D

const SPEED := 4.4
const Art := preload("res://scripts/tp/Art3D.gd")

var move_vector := Vector2.ZERO
var locked := false
var facing := Vector3(0, 0, 1)
var _sprite: Sprite3D
var _phase := 0.0
var _tex_idle: Texture2D
var _tex_walk: Texture2D


func assemble() -> void:
	floor_snap_length = 0.22
	floor_max_angle = 0.9
	collision_layer = 1
	collision_mask = 1
	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.32
	cap.height = 1.5
	col.shape = cap
	col.position.y = 0.85
	add_child(col)
	_tex_idle = Art.tex("player_idle.png")
	_tex_walk = Art.tex("player_umbrella.png")
	_sprite = Sprite3D.new()
	_sprite.texture = _tex_idle
	_sprite.pixel_size = 0.00215
	_sprite.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	_sprite.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_sprite.alpha_scissor_threshold = 0.12
	_sprite.transparent = true
	_sprite.shaded = true
	_sprite.position = Vector3(0, 0.98, 0)
	add_child(_sprite)


func set_joystick(v: Vector2) -> void:
	move_vector = v


func _physics_process(delta: float) -> void:
	var keys := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	var stick: Vector2 = move_vector if move_vector.length() > 0.12 else keys
	if locked:
		stick = Vector2.ZERO
	var cam := get_viewport().get_camera_3d()
	var forward := Vector3(0, 0, 1)
	var right := Vector3(1, 0, 0)
	if cam:
		forward = -cam.global_transform.basis.z
		forward.y = 0.0
		if forward.length() > 0.01:
			forward = forward.normalized()
		right = cam.global_transform.basis.x
		right.y = 0.0
		if right.length() > 0.01:
			right = right.normalized()
	var dir := right * stick.x + forward * -stick.y
	if dir.length() > 1.0:
		dir = dir.normalized()
	velocity.x = dir.x * SPEED
	velocity.z = dir.z * SPEED
	velocity.y -= 18.0 * delta
	if dir.length() > 0.08:
		facing = dir.normalized()
		rotation.y = lerp_angle(rotation.y, atan2(facing.x, facing.z), clampf(delta * 8.0, 0.0, 1.0))
		_phase += delta * 10.0
		if _sprite:
			_sprite.texture = _tex_walk
	else:
		_phase = move_toward(_phase, 0.0, delta * 6.0)
		if _sprite:
			_sprite.texture = _tex_idle
	if _sprite:
		_sprite.position.y = 0.98 + abs(sin(_phase)) * 0.045
	move_and_slide()
