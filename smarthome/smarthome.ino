
#define ENA 5
#define IN1 7
#define IN2 8

#define MOTOR_SPEED 150

void setup() {

  Serial.begin(9600);

  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);

  Serial.println("MOTOR TEST STARTED");
}

void loop() {

  // FORWARD
  Serial.println("MOTOR FORWARD");

  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, MOTOR_SPEED);

  delay(3000);

  // STOP
  Serial.println("MOTOR STOP");

  analogWrite(ENA, 0);
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);

  delay(2000);

  // REVERSE
  Serial.println("MOTOR REVERSE");

  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, MOTOR_SPEED);

  delay(3000);

  // STOP
  Serial.println("MOTOR STOP");

  analogWrite(ENA, 0);
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);

  delay(2000);
}
