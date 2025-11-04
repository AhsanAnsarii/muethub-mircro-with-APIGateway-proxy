type UserType = 'student' | 'teacher' | 'unknown';

export function getUserType(email: string): UserType {
  if (typeof email !== 'string') {
    return 'unknown';
  }

  const teacherPattern = /^[a-z]+\.[a-z]+@teacher\.muet\.edu\.pk$/i;
  const studentPattern = /^[0-9a-z]+@students\.muet\.edu\.pk$/i;

  if (teacherPattern.test(email)) {
    return 'teacher';
  } else if (studentPattern.test(email)) {
    return 'student';
  } else {
    return 'unknown';
  }
}

export function getBatchCodeAndDept(email:string){
   const regex = /(\d{2})([a-z]{2,})\d{3}@students\.muet\.edu\.pk/i;
  const match = email.match(regex);

  if (match) {
    const batchCode = `${match[1]}${match[2]}`.toUpperCase(); // e.g., "21BSCS"
    const deptCode = match[2].toUpperCase(); // just the letters
    return { batchCode, deptCode };
  } else {
    return null;
  }
}

function validateExpiry(otpTime: number, minutes: number): boolean {
  const currentTime = Date.now();
  const differenceInMinutes = Math.abs(otpTime - currentTime) / 1000 / 60;

  console.log(`expiry = ${differenceInMinutes}`);
  return differenceInMinutes > minutes;
}

// Specific wrappers for 1-minute and 3-minute expiry
export function validateOneMinuteExpiry(otpTime: number): boolean {
  return validateExpiry(otpTime, 1);
}

export function validateThreeMinuteExpiry(otpTime: number): boolean {
  return validateExpiry(otpTime, 3);
}

export const generateOtpNumber = ()=>{
   return  Math.floor(1000+Math.random()*9000)
}


// // Example usage:
// const emails: string[] = [
//   'zartasha.baloch@teacher.muet.edu.pk',
//   'saqib.hussain@teacher.muet.edu.pk',
//   'sara.rajput@teacher.muet.edu.pk',
//   '21bscs049@students.muet.edu.pk',
//   '21bsm056@students.muet.edu.pk',
//   '22bba044@students.muet.edu.pk',
//   '21cs018@students.muet.edu.pk',
//   '21el016@students.muet.edu.pk',
//   'shabana.hajano@teacher.muet.edu.pk',
//   'invalid.email@somewhere.com'
// ];

// // Display classification
// emails.forEach(email => {
//   const userType = getUserType(email);
//   console.log(`${email} => ${userType}`);
// });